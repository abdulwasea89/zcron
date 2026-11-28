"""Add marked sample records to a local development gym, once."""
import asyncio

from sqlalchemy import func, select

from app.core.config import settings
from app.db.session import async_session_maker
from app.models.organization import Organization
from app.models.plan import MembershipPlan
from scripts.seed_demo import seed


async def main():
    if not settings.is_sqlite or settings.app_env.lower() not in {"development", "dev", "test"}:
        raise RuntimeError("This sample-data command only runs against local development SQLite")
    async with async_session_maker() as session:
        org = (await session.execute(select(Organization).where(func.lower(Organization.org_code) == "work-setu-jy8"))).scalar_one()
        existing = (await session.execute(select(MembershipPlan.id).where(
            MembershipPlan.organization_id == org.id, MembershipPlan.name == "[Demo] Monthly Unlimited",
        ))).first()
        if existing:
            print("Sample data already exists; nothing changed.")
            return
        await seed(session, target=org)
        print("Sample data added to WORK-SETU-JY8.")


if __name__ == "__main__":
    asyncio.run(main())
