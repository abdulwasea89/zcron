"""Generate the API reference in ``docs/api/reference/`` from the live FastAPI app.

The reference is derived from the code, never hand-written, so it cannot drift:

* method, path, summary, parameters and schemas come from the OpenAPI document;
* required auth, role and capability come from each route's dependency graph;
* ``file:line`` references come from the handler and the services it calls;
* error responses come from the ``HTTPException``s the handler and the code it
  calls can raise (two calls deep), plus the auth and permission dependencies;
* when a handler has no docstring, the description is taken from the docstring
  of the service function it delegates to, and labelled as such.

Run from ``backend/``::

    .venv/bin/python scripts/generate_api_docs.py

Output is deterministic, so a clean diff after re-running means the docs are current.
"""

from __future__ import annotations

import ast
import inspect
import os
import re
import sys
import textwrap
from collections import defaultdict
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
REPO = BACKEND.parent
OUT = REPO / "docs" / "api" / "reference"
sys.path.insert(0, str(BACKEND))
os.environ.setdefault("USE_CLOUD_DB", "no")

from fastapi.routing import APIRoute, APIWebSocketRoute, iter_route_contexts  # noqa: E402

from app.main import app  # noqa: E402

HTTP_ORDER = ["GET", "POST", "PUT", "PATCH", "DELETE"]
SPEC = app.openapi()
SCHEMAS = SPEC.get("components", {}).get("schemas", {})


def rel(path: str | None) -> str:
    if not path:
        return ""
    try:
        return str(Path(path).resolve().relative_to(REPO))
    except ValueError:
        return path


def slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


# --------------------------------------------------------------------- schemas
def ref_name(ref: str) -> str:
    return ref.rsplit("/", 1)[-1]


def type_of(schema: dict, used: set[str]) -> str:
    """Render a JSON-schema fragment as a compact type string."""

    if not schema:
        return "any"
    if "$ref" in schema:
        name = ref_name(schema["$ref"])
        used.add(name)
        return f"[`{name}`](#{slug(name)})"
    for key in ("anyOf", "oneOf"):
        if key in schema:
            parts = [type_of(s, used) for s in schema[key]]
            parts = [p for p in parts if p != "`null`"]
            nullable = len(parts) != len(schema[key])
            text = " \\| ".join(parts)
            return f"{text}?" if nullable else text
    if "allOf" in schema:
        return " & ".join(type_of(s, used) for s in schema["allOf"])
    if "enum" in schema:
        return "enum(" + ", ".join(f"`{v}`" for v in schema["enum"]) + ")"
    kind = schema.get("type")
    if kind == "array":
        return f"{type_of(schema.get('items', {}), used)}[]"
    if kind == "object":
        extra = schema.get("additionalProperties")
        if isinstance(extra, dict):
            return f"map<string, {type_of(extra, used)}>"
        return "object"
    if kind is None:
        return "any"
    fmt = schema.get("format")
    return f"`{kind}`" if not fmt else f"`{kind}` ({fmt})"


def schema_rows(schema: dict, used: set[str]) -> list[str]:
    props = schema.get("properties", {})
    required = set(schema.get("required", []))
    rows = []
    for name, prop in props.items():
        desc = (prop.get("description") or prop.get("title") or "").replace("\n", " ").replace("|", "\\|")
        default = ""
        if "default" in prop and prop["default"] is not None:
            default = f"`{prop['default']!r}`".replace("|", "\\|")
        rows.append(
            f"| `{name}` | {type_of(prop, used)} | {'yes' if name in required else 'no'} | {default} | {desc} |"
        )
    return rows


def render_schema(name: str, used: set[str], seen: set[str]) -> list[str]:
    schema = SCHEMAS.get(name)
    if schema is None or name in seen:
        return []
    seen.add(name)
    out = [f"### {name}", ""]
    if schema.get("enum"):
        out += ["Allowed values: " + ", ".join(f"`{v}`" for v in schema["enum"]), ""]
    elif schema.get("properties"):
        out += [
            "| Field | Type | Required | Default | Description |",
            "| --- | --- | --- | --- | --- |",
            *schema_rows(schema, used),
            "",
        ]
    else:
        out += [f"Type: {type_of(schema, used)}", ""]
    return out


# ------------------------------------------------------------------------ auth
def dependency_calls(dependant) -> list:
    calls = []
    for dep in getattr(dependant, "dependencies", []):
        if dep.call is not None:
            calls.append(dep.call)
        calls.extend(dependency_calls(dep))
    return calls


def closure_value(fn, name: str):
    try:
        code = fn.__code__
        for var, cell in zip(code.co_freevars, fn.__closure__ or ()):
            if var == name:
                return cell.cell_contents
    except Exception:
        return None
    return None


def auth_of(route: APIRoute) -> dict:
    calls = dependency_calls(route.dependant)
    names = {getattr(c, "__name__", "") for c in calls}
    info = {"auth": "No access token required", "roles": None, "capability": None, "writable": False}
    if "get_tenant" in names or any(n in names for n in ("_dep",)):
        info["auth"] = "Bearer JWT + `X-Organization-Id` (tenant-scoped)"
    elif "get_current_user" in names:
        info["auth"] = "Bearer JWT (not scoped to an organization)"
    for call in calls:
        roles = closure_value(call, "roles")
        if roles:
            info["roles"] = ", ".join(getattr(r, "value", str(r)) for r in roles)
            info["auth"] = "Bearer JWT + `X-Organization-Id` (tenant-scoped)"
        cap = closure_value(call, "capability")
        if cap is not None:
            info["capability"] = getattr(cap, "value", str(cap))
            info["auth"] = "Bearer JWT + `X-Organization-Id` (tenant-scoped)"
        if getattr(call, "__name__", "") == "require_writable_org" or "writable" in getattr(call, "__name__", ""):
            info["writable"] = True
    return info


# ------------------------------------------------------------------ file refs
def service_refs(endpoint) -> list[str]:
    """Modules under ``app/`` that the handler calls into, as ``path:line`` refs."""

    try:
        tree = ast.parse(textwrap.dedent(inspect.getsource(endpoint)))
    except Exception:
        return []
    module = inspect.getmodule(endpoint)
    refs: dict[str, str] = {}
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        func = node.func
        target = None
        if isinstance(func, ast.Attribute) and isinstance(func.value, ast.Name):
            holder = getattr(module, func.value.id, None)
            target = getattr(holder, func.attr, None) if holder is not None else None
        elif isinstance(func, ast.Name):
            target = getattr(module, func.id, None)
        if target is None or not callable(target):
            continue
        try:
            file = inspect.getsourcefile(target)
            line = inspect.getsourcelines(target)[1]
        except (OSError, TypeError):
            continue
        path = rel(file)
        if not path.startswith("backend/app/") or "/api/" in path:
            continue
        refs[f"{path}:{line}"] = getattr(target, "__qualname__", getattr(target, "__name__", ""))
    return [f"`{ref}` — `{name}`" for ref, name in sorted(refs.items())]


# -------------------------------------------------------------- error codes
_STATUS_NAME = re.compile(r"HTTP_(\d{3})_")


def _resolve(module, func):
    """The app function a call expression refers to, or None."""

    if isinstance(func, ast.Attribute) and isinstance(func.value, ast.Name):
        holder = getattr(module, func.value.id, None)
        return getattr(holder, func.attr, None) if holder is not None else None
    if isinstance(func, ast.Name):
        return getattr(module, func.id, None)
    return None


def _status_of(node) -> int | None:
    if isinstance(node, ast.Constant) and isinstance(node.value, int):
        return node.value
    if isinstance(node, ast.Attribute):
        match = _STATUS_NAME.match(node.attr)
        return int(match.group(1)) if match else None
    return None


def _detail_of(node, module=None) -> str | None:
    if isinstance(node, ast.Constant) and isinstance(node.value, str):
        return node.value
    if isinstance(node, ast.Name) and module is not None:  # a module-level message constant
        value = getattr(module, node.id, None)
        return value if isinstance(value, str) else None
    if isinstance(node, ast.JoinedStr):  # f-string: keep the text, mark the gaps
        return "".join(v.value if isinstance(v, ast.Constant) else "…" for v in node.values)
    if isinstance(node, ast.BinOp) and isinstance(node.op, ast.Add):  # "a " "b" split over lines
        left, right = _detail_of(node.left, module), _detail_of(node.right, module)
        return (left or "") + (right or "") if left or right else None
    return None


_RAISES_CACHE: dict[object, dict[int, set[str]]] = {}


def raised_errors(fn, depth: int = 2) -> dict[int, set[str]]:
    """Status codes (and literal messages) ``fn`` and the app code it calls can raise."""

    key = (fn, depth)
    if key in _RAISES_CACHE:
        return _RAISES_CACHE[key]
    found: dict[int, set[str]] = defaultdict(set)
    _RAISES_CACHE[key] = found  # guards recursion
    try:
        tree = ast.parse(textwrap.dedent(inspect.getsource(fn)))
        file = rel(inspect.getsourcefile(fn))
    except (OSError, TypeError, SyntaxError):
        return found
    if not file.startswith("backend/app/"):
        return found
    module = inspect.getmodule(fn)
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        name = node.func.attr if isinstance(node.func, ast.Attribute) else getattr(node.func, "id", "")
        if name == "HTTPException":
            code_node = node.args[0] if node.args else next((k.value for k in node.keywords if k.arg == "status_code"), None)
            detail_node = node.args[1] if len(node.args) > 1 else next((k.value for k in node.keywords if k.arg == "detail"), None)
            code = _status_of(code_node)
            if code:
                detail = _detail_of(detail_node, module) if detail_node is not None else None
                found[code]  # record the code even when the message is dynamic
                if detail:
                    found[code].add(detail.strip())
            continue
        if depth <= 0:
            continue
        target = _resolve(module, node.func)
        if target is None or not callable(target) or isinstance(target, type):
            continue
        try:
            path = rel(inspect.getsourcefile(target))
        except (OSError, TypeError):
            continue
        if path.startswith("backend/app/") and "/api/deps" not in path:
            for code, details in raised_errors(target, depth - 1).items():
                found[code] |= details
    return found


def auth_errors(info: dict) -> dict[int, set[str]]:
    errors: dict[int, set[str]] = defaultdict(set)
    if not info["auth"].startswith(("No access token", "Public route")):
        errors[401].add("Missing, invalid or expired access token, or the session was revoked")
    if "X-Organization-Id" in info["auth"]:
        errors[403].add("No access to organization")
    if info["roles"]:
        errors[403].add("Insufficient role")
    if info["capability"]:
        errors[403].add("This action is not permitted for your role.")
    if info["writable"]:
        errors[403].add("The gym's subscription is past due; the account is read-only.")
    return errors


def delegated_doc(endpoint) -> tuple[str, str] | None:
    """First paragraph of the docstring of the service the handler delegates to."""

    try:
        tree = ast.parse(textwrap.dedent(inspect.getsource(endpoint)))
    except (OSError, TypeError, SyntaxError):
        return None
    module = inspect.getmodule(endpoint)
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        target = _resolve(module, node.func)
        if target is None or not callable(target) or isinstance(target, type):
            continue
        try:
            path = rel(inspect.getsourcefile(target))
        except (OSError, TypeError):
            continue
        if not path.startswith("backend/app/services/"):
            continue
        doc = inspect.getdoc(target)
        if doc:
            return f"{target.__module__.rsplit('.', 1)[-1]}.{target.__name__}", doc.strip().split("\n\n")[0]
    return None


# --------------------------------------------------------------------- render
def param_rows(op: dict, used: set[str]) -> list[str]:
    rows = []
    for p in op.get("parameters", []):
        # Documented once in the API overview; repeating them buries real parameters.
        if p["in"] == "header" and p["name"].lower() in {"authorization", "x-organization-id"}:
            continue
        desc = (p.get("description") or "").replace("\n", " ").replace("|", "\\|")
        rows.append(
            f"| `{p['name']}` | {p['in']} | {type_of(p.get('schema', {}), used)} | "
            f"{'yes' if p.get('required') else 'no'} | {desc} |"
        )
    return rows


def body_schema(op: dict) -> tuple[str, dict] | None:
    body = op.get("requestBody", {}).get("content", {})
    for ctype, value in body.items():
        return ctype, value.get("schema", {})
    return None


def response_schema(op: dict) -> list[tuple[str, str, dict]]:
    out = []
    for code, resp in sorted(op.get("responses", {}).items()):
        content = resp.get("content", {})
        schema = next(iter(content.values()), {}).get("schema", {}) if content else {}
        out.append((code, resp.get("description", ""), schema))
    return out


def render_endpoint(route: APIRoute, method: str, used: set[str]) -> list[str]:
    op = SPEC["paths"][route.path][method.lower()]
    info = auth_of(route)
    if info["auth"].startswith("No access token") and "webhook" in route.path.lower():
        info["auth"] = "Public route, verified by the provider's signature or secret token"
    try:
        file = rel(inspect.getsourcefile(route.endpoint))
        line = inspect.getsourcelines(route.endpoint)[1]
    except (OSError, TypeError):
        file, line = "", 0

    title = op.get("summary") or route.name.replace("_", " ").title()
    out = [f"## {method} `{route.path}`", "", f"**{title}**", ""]
    doc = inspect.getdoc(route.endpoint)
    if doc:
        out += [doc.strip(), ""]
    else:
        delegated = delegated_doc(route.endpoint)
        if delegated:
            source, text = delegated
            out += [f"{text} _(from `{source}`)_", ""]

    out += ["| | |", "| --- | --- |", f"| Authentication | {info['auth']} |"]
    if info["roles"]:
        out.append(f"| Allowed roles | {info['roles']} |")
    if info["capability"]:
        out.append(f"| Required capability | `{info['capability']}` |")
    if info["writable"]:
        out.append("| Organization state | Must be writable (not read-only, suspended or cancelled) |")
    out.append(f"| Handler | `{file}:{line}` |")
    out.append(f"| Operation ID | `{op.get('operationId', '')}` |")
    if op.get("deprecated"):
        out.append("| Status | **Deprecated** |")
    out.append("")

    refs = service_refs(route.endpoint)
    if refs:
        out += ["**Calls into**", "", *[f"- {r}" for r in refs], ""]

    params = param_rows(op, used)
    if params:
        out += [
            "**Parameters**",
            "",
            "| Name | In | Type | Required | Description |",
            "| --- | --- | --- | --- | --- |",
            *params,
            "",
        ]
    body = body_schema(op)
    if body:
        ctype, schema = body
        out += [f"**Request body** (`{ctype}`): {type_of(schema, used)}", ""]
    responses = response_schema(op)
    if responses:
        out += ["**Responses**", "", "| Status | Description | Body |", "| --- | --- | --- |"]
        for code, desc, schema in responses:
            out.append(f"| `{code}` | {desc.replace('|', chr(92) + '|')} | {type_of(schema, used) if schema else ''} |")
        out.append("")
    errors = auth_errors(info)
    for code, details in raised_errors(route.endpoint).items():
        errors[code] |= details
    if errors:
        out += [
            "**Errors** (body: `{\"detail\": \"…\"}`)",
            "",
            "| Status | When |",
            "| --- | --- |",
        ]
        for code in sorted(errors):
            when = "; ".join(sorted(errors[code])) or "See message"
            out.append(f"| `{code}` | {when.replace('|', chr(92) + '|')} |")
        out.append("")
    return out


def group_name(route) -> str:
    try:
        return Path(inspect.getsourcefile(route.endpoint)).stem
    except (OSError, TypeError):
        return "misc"


class _MountedRoute:
    """A route as mounted: its original object, but with the full prefixed path."""

    def __init__(self, route, path: str) -> None:
        self._route = route
        self.path = path

    def __getattr__(self, name):
        return getattr(self._route, name)


def mounted_routes():
    """Every route with its effective path.

    FastAPI >= 0.165 keeps included routers as wrappers, so ``app.routes`` no
    longer lists their routes; ``iter_route_contexts`` resolves them.
    """

    for ctx in iter_route_contexts(app.routes):
        yield _MountedRoute(ctx.original_route, ctx.path)


def build() -> None:
    groups: dict[str, list[APIRoute]] = defaultdict(list)
    sockets: list[APIWebSocketRoute] = []
    for route in mounted_routes():
        if isinstance(route._route, APIRoute) and route.include_in_schema:
            groups[group_name(route)].append(route)
        elif isinstance(route._route, APIWebSocketRoute):
            sockets.append(route)

    # Refuse to replace the reference with a partial one: every operation in the
    # OpenAPI document must have been found as a route.
    expected = sum(1 for ops in SPEC["paths"].values() for m in ops if m.upper() in HTTP_ORDER)
    found = sum(len(r.methods - {"HEAD", "OPTIONS"}) for rs in groups.values() for r in rs)
    if found != expected:
        sys.exit(f"error: found {found} routes but the OpenAPI document has {expected}; not writing docs")

    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.md"):
        old.unlink()

    index_rows = []
    total = 0
    for name in sorted(groups):
        routes = groups[name]
        used: set[str] = set()
        body: list[str] = []
        count = 0
        for route in routes:
            for method in sorted(route.methods - {"HEAD", "OPTIONS"}, key=lambda m: HTTP_ORDER.index(m) if m in HTTP_ORDER else 99):
                body += render_endpoint(route, method, used)
                count += 1
        seen: set[str] = set()
        queue = sorted(used)
        schema_md: list[str] = []
        while queue:
            current = queue.pop(0)
            extra: set[str] = set()
            schema_md += render_schema(current, extra, seen)
            queue += sorted(extra - seen - set(queue))
        source = rel(inspect.getsourcefile(routes[0].endpoint))
        title = {"main": "Health"}.get(name, name.replace("_", " ").title())
        name = {"main": "health"}.get(name, name)
        page = [
            f"# {title} API",
            "",
            f"> Generated from `{source}`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.",
            "",
            f"{count} endpoint{'s' if count != 1 else ''}. See the [API overview](../overview.md) for authentication, "
            "tenancy, idempotency and error conventions.",
            "",
            "| Method | Path | Summary |",
            "| --- | --- | --- |",
        ]
        for route in routes:
            for method in sorted(route.methods - {"HEAD", "OPTIONS"}, key=lambda m: HTTP_ORDER.index(m) if m in HTTP_ORDER else 99):
                op = SPEC["paths"][route.path][method.lower()]
                summary = (op.get("summary") or route.name).replace("|", "\\|")
                page.append(f"| {method} | `{route.path}` | {summary} |")
        page += ["", "---", "", *body]
        if schema_md:
            page += ["---", "", "## Schemas", "", *schema_md]
        (OUT / f"{name}.md").write_text("\n".join(page).rstrip() + "\n", encoding="utf8")
        index_rows.append((name, title, source, count))
        total += count

    ws_lines = []
    for route in sockets:
        file = rel(inspect.getsourcefile(route.endpoint))
        line = inspect.getsourcelines(route.endpoint)[1]
        ws_lines.append(f"| WebSocket | `{route.path}` | `{file}:{line}` |")

    index = [
        "# API reference",
        "",
        "> Generated from the FastAPI application. Do not edit by hand — run "
        "`backend/scripts/generate_api_docs.py`.",
        "",
        f"**{total} HTTP endpoints** across {len(index_rows)} modules"
        f"{f' and {len(sockets)} WebSocket route' + ('s' if len(sockets) != 1 else '') if sockets else ''}. "
        "Read the [API overview](../overview.md) first: it explains the headers every request needs.",
        "",
        "| Module | Endpoints | Source |",
        "| --- | --- | --- |",
    ]
    for name, title, source, count in index_rows:
        index.append(f"| [{title}]({name}.md) | {count} | `{source}` |")
    if ws_lines:
        index += ["", "## Realtime", "", "| Type | Path | Handler |", "| --- | --- | --- |", *ws_lines]
    (OUT / "README.md").write_text("\n".join(index) + "\n", encoding="utf8")
    print(f"wrote {len(index_rows)} module pages, {total} endpoints, {len(sockets)} websocket routes -> {rel(str(OUT))}")


if __name__ == "__main__":
    build()
