"""Workflows: deterministic paths that use the model for one step (ADR 018).

Not every job should be an autonomous agent. The weekly briefing has a fixed
shape — gather known numbers, then narrate them — so it is a workflow: the data
fetch is deterministic and only the summary is model-driven. This is the
"prompt chaining" pattern, and it costs one model call with no tools bound.
"""

from __future__ import annotations

from langchain_core.messages import HumanMessage, SystemMessage
from sqlalchemy.ext.asyncio import AsyncSession

from app.agent.model import build_chat_model
from app.core.constants import Role
from app.core.permissions import Capability, role_has
from app.services import analytics_service
from app.services import payroll_service as payroll
from app.services import receipts_service as receipts

_SYSTEM = (
    "You write a short, factual briefing for a gym owner. Use only the numbers "
    "provided. Lead with the headline, then flag anything that needs action "
    "(pending approvals, receipts to review, a payroll run not yet finalized). "
    "Use plain text, no markdown, identifiers, or invented numbers. "
    "Keep it concise and specific."
)


async def weekly_briefing(session: AsyncSession, *, org_id: str, role: Role) -> str:
    """Gather the org's numbers and narrate them in one model call.

    Unlike the chat agent, this binds no tools: the fetch is fixed, so there is
    nothing for the model to decide and nothing for it to get wrong.
    """

    metrics = await analytics_service.headline_metrics(session, org_id=org_id)
    revenue = await analytics_service.revenue_analytics(session, org_id=org_id)
    pending = await receipts.review_queue(session, org_id=org_id)
    runs = await payroll.list_runs(session, org_id=org_id) if role_has(role, Capability.RUN_PAYROLL) else []

    lines = [
        f"- Headline: {metrics}",
        f"- Revenue: {revenue}",
        f"- Pending receipts: {len(pending)}",
    ]
    if role_has(role, Capability.RUN_PAYROLL):
        lines.append(f"- Payroll runs: {len(runs)}")

    model = build_chat_model()
    response = await model.ainvoke(
        [SystemMessage(content=_SYSTEM), HumanMessage(content="\n".join(lines))]
    )
    headline = [
        f"{key.replace('_', ' ').capitalize()}: {revenue.get('currency', 'USD')} {value:.2f}"
        if key == "today_revenue" else f"{key.replace('_', ' ').capitalize()}: {value}"
        for key, value in metrics.items()
    ]
    money_lines = []
    for currency, totals in revenue.get("revenue_by_currency", {}).items():
        money_lines.append(f"{currency} collected (net): {totals['total_revenue']}")
        for method, amount in totals["revenue_by_method"].items():
            money_lines.append(f"  {method.replace('_', ' ').capitalize()}: {amount}")
    for currency, amount in revenue.get("operating_expenses_by_currency", {}).items():
        money_lines.append(f"{currency} operating expenses: {amount}")
    members = [f"{status.replace('_', ' ').capitalize()}: {count}" for status, count in revenue.get("member_count_by_status", {}).items()]
    sections = ["AI summary", str(response.content), "", "Workspace overview (UTC)", *headline,
                "", "All-time collections and expenses", *(money_lines or ["No recorded amounts."]),
                "", "Members by status", *(members or ["No members recorded."]),
                "", f"Receipts awaiting review: {len(pending)}"]
    if role_has(role, Capability.RUN_PAYROLL):
        sections.extend(["", f"Payroll runs: {len(runs)}"])
    return "\n".join(sections)
