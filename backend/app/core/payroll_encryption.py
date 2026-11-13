"""Encrypt staff bank account details used for payroll bank-transfer files.

Production requires ``PAYROLL_ENCRYPTION_KEY`` (a Fernet key) so a database
dump alone never exposes account numbers. Development derives a key from
``SECRET_KEY`` so local setups work without extra configuration.
"""

from __future__ import annotations

import base64
import hashlib
import json

from cryptography.fernet import Fernet

from app.core.config import settings

_PREFIX = "enc:v1:"


def _fernet() -> Fernet:
    key = settings.payroll_encryption_key
    if not key and settings.app_env.strip().lower() not in {"prod", "production"}:
        key = base64.urlsafe_b64encode(
            hashlib.sha256(b"acron:payroll:" + settings.secret_key.encode()).digest()
        ).decode()
    if not key:
        raise RuntimeError("PAYROLL_ENCRYPTION_KEY must be configured.")
    return Fernet(key.encode())


def encrypt_bank_details(details: dict[str, str | None]) -> str:
    return _PREFIX + _fernet().encrypt(json.dumps(details, separators=(",", ":")).encode()).decode()


def decrypt_bank_details(token: str) -> dict[str, str | None]:
    if not token.startswith(_PREFIX):
        raise ValueError("Bank details are not encrypted.")
    return json.loads(_fernet().decrypt(token.removeprefix(_PREFIX).encode()))
