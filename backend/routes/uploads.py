# VolunteerOS — Upload Routes
from fastapi import APIRouter, HTTPException
from services.gemini_service import GeminiService
from services.encryption_service import EncryptionService, AuditLogger
from services.alert_service import AlertService
from datetime import datetime, timezone
import secrets

router = APIRouter()
_uploads: list = []

@router.post("/text", summary="Upload raw text field data for AI extraction")
async def upload_text(payload: dict):
    raw_text = payload.get("raw_text", "")
    ngo_id   = payload.get("ngo_id", "unknown")
    if not raw_text:
        raise HTTPException(400, "raw_text required")

    # Run Gemini extraction
    needs = await GeminiService.extract_needs(raw_text)
    summary = await GeminiService.summarise_upload(raw_text, len(needs))

    upload_rec = {
        "id":             "u" + secrets.token_hex(4),
        "ngo_id":         ngo_id,
        "raw_blob":       raw_text[:500] + "..." if len(raw_text) > 500 else raw_text,
        "file_type":      "text",
        "extracted_needs": needs,
        "gemini_summary": summary,
        "confidence_score": sum(n.get("confidence",0.8) for n in needs)/max(len(needs),1),
        "is_fake":        any(n.get("suspicious") for n in needs),
        "created_at":     datetime.now(timezone.utc).isoformat(),
    }
    enc = EncryptionService.encrypt(upload_rec)
    upload_rec["enc_hash"] = enc["enc_hash"]
    _uploads.append(upload_rec)

    # Trigger alerts for Critical/High needs
    for need in needs:
        if need.get("priority") in ("Critical", "High"):
            await AlertService.trigger_need_alert(need, [], ngo_id)

    AuditLogger.log("AI_EXTRACT", ngo_id, f"uploads/{upload_rec['id']}")
    return upload_rec

@router.post("/file", summary="Upload file (PDF/image) for Cloud Vision OCR + extraction")
async def upload_file():
    # In production: Cloud Vision API extracts text, then Gemini processes it
    return {"message": "File upload: Cloud Vision OCR → Gemini pipeline. Implement with python-multipart + google-cloud-vision."}

@router.get("", summary="List all uploads for current NGO")
async def list_uploads(ngo_id: str = ""):
    if ngo_id:
        return [u for u in _uploads if u["ngo_id"] == ngo_id]
    return _uploads
