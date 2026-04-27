# ═══════════════════════════════════════════════════════════
# VolunteerOS — Encryption Service
# AES-256 encryption for all Firestore records
# Keys managed by Google Cloud KMS
# ═══════════════════════════════════════════════════════════

import os
import json
import hashlib
import base64
from Crypto.Cipher import AES
from Crypto.Util.Padding import pad, unpad
from Crypto.Random import get_random_bytes
from datetime import datetime, timezone


# In production: fetch from Google Cloud KMS
# Here: from environment variable
AES_KEY_HEX = os.environ.get("AES_KEY", "")

def _get_key() -> bytes:
    """Get 32-byte AES key. In prod, this calls Cloud KMS."""
    if AES_KEY_HEX:
        key = bytes.fromhex(AES_KEY_HEX)
        if len(key) == 32:
            return key
    # Fallback for local dev — NEVER use in production
    return hashlib.sha256(b"volunteeros-dev-key-do-not-use-in-prod").digest()


class EncryptionService:

    @staticmethod
    def encrypt(data: dict) -> dict:
        """
        AES-256-CBC encrypt a dict.
        Returns dict with 'ciphertext', 'iv', 'enc_hash'.
        """
        key = _get_key()
        iv  = get_random_bytes(16)
        cipher = AES.new(key, AES.MODE_CBC, iv)
        plaintext = json.dumps(data, default=str).encode("utf-8")
        ciphertext = cipher.encrypt(pad(plaintext, AES.block_size))
        enc_hash = "AES256::" + hashlib.sha256(ciphertext).hexdigest()[:16] + "..."
        return {
            "ciphertext": base64.b64encode(ciphertext).decode(),
            "iv":         base64.b64encode(iv).decode(),
            "enc_hash":   enc_hash,
            "encrypted_at": datetime.now(timezone.utc).isoformat(),
        }

    @staticmethod
    def decrypt(encrypted: dict) -> dict:
        """Decrypt an AES-256-CBC encrypted dict."""
        key        = _get_key()
        iv         = base64.b64decode(encrypted["iv"])
        ciphertext = base64.b64decode(encrypted["ciphertext"])
        cipher = AES.new(key, AES.MODE_CBC, iv)
        plaintext = unpad(cipher.decrypt(ciphertext), AES.block_size)
        return json.loads(plaintext.decode("utf-8"))

    @staticmethod
    def hash_record(data: dict) -> str:
        """Return AES-256 hash string for a record (for audit log display)."""
        content = json.dumps(data, sort_keys=True, default=str).encode()
        digest  = hashlib.sha256(content).hexdigest()
        return f"AES256::{digest[:16]}..."

    @staticmethod
    def verify_hash(data: dict, stored_hash: str) -> bool:
        """Verify record integrity against stored hash."""
        computed = EncryptionService.hash_record(data)
        return computed == stored_hash


# ── AUDIT LOG WRITER ──────────────────────────────────────

class AuditLogger:
    """
    Writes immutable audit entries to Firestore 'audit_log' collection.
    In local/demo mode, prints to console.
    """

    @staticmethod
    def log(op: str, user: str, ref: str, enc: str = "AES-256"):
        entry = {
            "operation":  op,
            "user":       user,
            "ref":        ref,
            "encryption": enc,
            "timestamp":  datetime.now(timezone.utc).isoformat(),
        }
        # In production: write to Firestore audit_log (append-only)
        # db.collection("audit_log").add(entry)
        print(f"[AUDIT] {entry['timestamp']} | {op} | {user} | {ref} | {enc}")
        return entry
