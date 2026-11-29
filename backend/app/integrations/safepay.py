"""Safepay (Pakistan) API client, scoped to one gym's own merchant account.

Endpoints and payload shapes follow Safepay's API reference
(apidocs.getsafepay.com) and its official Python library. Amounts are always in
the currency's lowest denomination (PKR 100.00 -> 10000).
"""

from __future__ import annotations

import hashlib
import hmac
import json
from decimal import ROUND_HALF_UP, Decimal
from urllib.parse import quote, urlencode

import httpx

HOSTS = {
    # environment: (API base URL, hosted checkout base URL)
    "production": ("https://api.getsafepay.com", "https://getsafepay.com"),
    "sandbox": ("https://sandbox.api.getsafepay.com", "https://sandbox.api.getsafepay.com"),
}
CURRENCIES = frozenset({"PKR", "USD", "GBP", "EUR", "CAD", "AED", "SAR"})
SIGNATURE_HEADER = "X-SFPY-SIGNATURE"
TIMEOUT_SECONDS = 20


class SafepayError(Exception):
    """A Safepay call failed. ``rejected`` means Safepay answered and refused;
    otherwise the outcome is unknown (network error or server fault)."""

    def __init__(self, message: str, *, status_code: int | None = None) -> None:
        super().__init__(message)
        self.status_code = status_code

    @property
    def rejected(self) -> bool:
        return self.status_code is not None and 400 <= self.status_code < 500


def minor_units(amount: float | Decimal) -> int:
    return int((Decimal(str(amount)) * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def verify_signature(payload: bytes, signature: str | None, secret: str) -> bool:
    """HMAC-SHA512 of the webhook, hex, in ``X-SFPY-SIGNATURE``.

    Safepay's documentation disagrees on what is signed, so — like its official
    Python library — accept the raw body or its compact JSON re-encoding. Both
    require the shared secret. Money is only ever credited after re-reading the
    payment from Safepay, never from the webhook body alone.
    """

    if not signature or not secret:
        return False
    given = signature.strip().lower().encode()
    candidates = [payload]
    try:
        candidates.append(json.dumps(json.loads(payload), separators=(",", ":")).encode())
    except ValueError:
        return False
    return any(
        hmac.compare_digest(hmac.new(secret.encode(), body, hashlib.sha512).hexdigest().encode(), given)
        for body in candidates
    )


class SafepayClient:
    def __init__(self, *, environment: str, public_key: str, secret_key: str,
                 transport: httpx.AsyncBaseTransport | None = None) -> None:
        if environment not in HOSTS:
            raise ValueError("environment must be 'sandbox' or 'production'")
        self.environment = environment
        self.public_key = public_key
        self._secret_key = secret_key
        self.api_base, self.checkout_base = HOSTS[environment]
        self._transport = transport

    async def _request(self, method: str, path: str, body: dict | None = None):
        headers = {"Accept": "application/json", "X-SFPY-MERCHANT-SECRET": self._secret_key}
        try:
            async with httpx.AsyncClient(base_url=self.api_base, timeout=TIMEOUT_SECONDS,
                                         transport=self._transport) as client:
                response = await client.request(method, path, json=body, headers=headers)
        except httpx.HTTPError as exc:
            raise SafepayError("Could not reach Safepay.") from exc
        try:
            payload = response.json()
        except ValueError:
            payload = None
        if not response.is_success or not isinstance(payload, dict) or "data" not in payload:
            # Never include the request or its headers: they carry the secret key.
            raise SafepayError(f"Safepay returned HTTP {response.status_code}.",
                               status_code=response.status_code)
        return payload["data"]

    async def auth_token(self) -> str:
        """Short-lived (1 hour) token used in the checkout URL."""

        token = await self._request("POST", "/client/passport/v1/token")
        if not isinstance(token, str) or not token:
            raise SafepayError("Safepay returned no authentication token.")
        return token

    async def create_tracker(self, *, amount_minor: int, currency: str, order_id: str) -> str:
        data = await self._request("POST", "/order/payments/v3/", {
            "merchant_api_key": self.public_key,
            "intent": "CYBERSOURCE",
            "mode": "payment",
            "currency": currency,
            "amount": amount_minor,
            "include_fees": False,
            "metadata": {"order_id": order_id},
        })
        token = ((data or {}).get("tracker") or {}).get("token")
        if not isinstance(token, str) or not token:
            raise SafepayError("Safepay returned no payment tracker.")
        return token

    async def fetch_tracker(self, tracker: str) -> dict:
        data = await self._request("GET", f"/reporter/api/v1/payments/{quote(tracker, safe='')}")
        if not isinstance(data, dict):
            raise SafepayError("Safepay returned an unexpected payment record.")
        inner = data.get("tracker")
        return inner if isinstance(inner, dict) else data

    async def refund(self, tracker: str, *, amount_minor: int, currency: str) -> dict:
        data = await self._request("POST", f"/order/payments/v3/{quote(tracker, safe='')}/refund",
                                   {"currency": currency, "amount": amount_minor})
        inner = (data or {}).get("tracker") if isinstance(data, dict) else None
        if not isinstance(inner, dict):
            raise SafepayError("Safepay returned an unexpected refund result.")
        return inner

    def checkout_url(self, *, tracker: str, auth_token: str, redirect_url: str,
                     cancel_url: str, source: str = "hosted") -> str:
        params = urlencode({
            "tbt": auth_token, "tracker": tracker, "environment": self.environment,
            "source": source, "redirect_url": redirect_url, "cancel_url": cancel_url,
        })
        return f"{self.checkout_base}/embedded/?{params}"
