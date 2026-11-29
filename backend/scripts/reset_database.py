"""One command for the cloud database: back up, empty, update, verify.

    uv run python scripts/reset_database.py                   # asks before deleting
    uv run python scripts/reset_database.py --keep-data       # only back up and update

Uses CLOUD_DATABASE_URL from backend/.env. Every row in every table is deleted
(unless --keep-data), after a copy is saved to backend/db-backups/. That folder
holds personal data: keep it private and delete it when no longer needed.
"""

from __future__ import annotations

import argparse
import asyncio
import gzip
import json
import os
import socket
import sys
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[1]
CONFIRMATION = "DELETE ALL DATA"

# Some networks have broken IPv6 routes to the database host, which makes the
# connection time out. Use IPv4 for this script.
_getaddrinfo = socket.getaddrinfo


def _ipv4_only(host, port, family=0, *args, **kwargs):
    return _getaddrinfo(host, port, socket.AF_INET, *args, **kwargs)


def _prepare_environment() -> str:
    values = {}
    for line in (ROOT / ".env").read_text().splitlines():
        key, sep, value = line.partition("=")
        if sep and not key.lstrip().startswith("#"):
            values[key.strip()] = value.strip().strip('"')
    url = os.environ.get("CLOUD_DATABASE_URL") or values.get("CLOUD_DATABASE_URL", "")
    if not url:
        sys.exit("CLOUD_DATABASE_URL is empty in backend/.env.")
    parts = urlsplit(url)
    # Schema changes need a direct connection, not Neon's connection pooler.
    url = urlunsplit(parts._replace(netloc=parts.netloc.replace("-pooler.", ".")))
    # A maintenance run: production-only settings checks don't apply to it.
    os.environ.update(APP_ENV="development", USE_CLOUD_DB="yes", CLOUD_DATABASE_URL=url)
    socket.getaddrinfo = _ipv4_only
    return urlsplit(url).hostname or "?"


async def _with_database(work):
    from sqlalchemy.ext.asyncio import create_async_engine

    from app.core.config import settings

    engine = create_async_engine(settings.database_url, hide_parameters=True,
                                 connect_args={"ssl": settings.database_ssl_mode, "timeout": 60})
    try:
        async with engine.begin() as connection:
            return await work(connection)
    finally:
        await engine.dispose()


async def _counts(connection) -> dict[str, int]:
    from sqlalchemy import text

    tables = [r[0] for r in await connection.execute(text(
        "select tablename from pg_tables where schemaname = 'public' and tablename <> 'alembic_version' order by 1"))]
    return {t: (await connection.execute(text(f'select count(*) from public."{t}"'))).scalar() for t in tables}


async def _backup(connection, folder: Path) -> int:
    from sqlalchemy import text

    await connection.execute(text("select set_config('app.rls_bypass', 'on', true)"))
    folder.mkdir(parents=True, mode=0o700)
    saved = 0
    for table, count in (await _counts(connection)).items():
        if not count:
            continue
        rows = (await connection.execute(text(f'select row_to_json(t)::text from public."{table}" t'))).scalars().all()
        path = folder / f"{table}.jsonl.gz"
        with gzip.open(path, "wt", encoding="utf-8") as out:
            out.write("\n".join(rows) + "\n")
        path.chmod(0o600)
        if len(rows) != count:
            raise RuntimeError(f"Backup of {table} is incomplete; nothing was deleted.")
        saved += len(rows)
    version = (await connection.execute(text("select version_num from alembic_version"))).scalar()
    (folder / "manifest.json").write_text(json.dumps({"schema_version": version, "rows": saved}))
    return saved


async def _empty(connection) -> None:
    from sqlalchemy import text

    tables = list(await _counts(connection))
    if tables:
        names = ", ".join(f'public."{t}"' for t in tables)
        await connection.execute(text(f"TRUNCATE TABLE {names} RESTART IDENTITY CASCADE"))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--keep-data", action="store_true", help="back up and update, delete nothing")
    parser.add_argument("--confirm", help=f'skip the question by passing "{CONFIRMATION}"')
    args = parser.parse_args()
    host = _prepare_environment()
    os.chdir(ROOT)
    sys.path.insert(0, str(ROOT))

    before = asyncio.run(_with_database(_counts))
    print(f"Database: {host}\nTables: {len(before)}   Rows: {sum(before.values())}")
    if not args.keep_data:
        answer = args.confirm or input(f'Type "{CONFIRMATION}" to erase every row: ')
        if answer != CONFIRMATION:
            print("Cancelled. Nothing was changed.")
            return 1

    folder = ROOT / "db-backups" / datetime.now().strftime("%Y%m%d-%H%M%S")
    saved = asyncio.run(_with_database(lambda c: _backup(c, folder)))
    print(f"1. Backup saved: {saved} rows in {folder}")
    if not args.keep_data:
        asyncio.run(_with_database(_empty))
        print("2. All tables emptied")

    from alembic.config import Config

    from alembic import command

    command.upgrade(Config(str(ROOT / "alembic.ini")), "head")

    async def verify(connection):
        from sqlalchemy import text

        version = (await connection.execute(text("select version_num from alembic_version"))).scalar()
        return version, await _counts(connection)

    version, after = asyncio.run(_with_database(verify))
    print(f"3. Database updated to {version}\nDone. Tables: {len(after)}   Rows: {sum(after.values())}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
