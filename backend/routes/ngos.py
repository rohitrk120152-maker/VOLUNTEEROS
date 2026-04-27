# VolunteerOS — NGO Routes
from fastapi import APIRouter, HTTPException
from models.models import NGOCreate, NGOResponse, NGOUpdate
from services.encryption_service import EncryptionService, AuditLogger
from services.rating_service import RatingService
from datetime import datetime, timezone
import secrets

router = APIRouter()

# In-memory store (replace with Firestore in production)
_ngos: dict = {
    "ng1": {
        "id": "ng1", "name": "Aaroha Foundation", "type": "Healthcare",
        "district": "Vaishali", "state": "Bihar", "registration_no": "NGO/BH/2019/001",
        "email": "aaroha@volunteeros.in", "contact": "+91-9801234567",
        "status": "Verified", "impact_score": 87.0, "needs_submitted": 12,
        "needs_resolved": 9, "volunteers_matched": 34, "confidence_avg": 0.92,
        "created_at": "2019-03-15T10:00:00Z",
        "location": {"lat": 25.68, "lng": 85.22},
    },
    "ng2": {
        "id": "ng2", "name": "Shiksha Setu", "type": "Education",
        "district": "Muzaffarpur", "state": "Bihar", "registration_no": "NGO/BH/2020/034",
        "email": "shiksha@volunteeros.in", "contact": "+91-9812345678",
        "status": "Verified", "impact_score": 82.0, "needs_submitted": 8,
        "needs_resolved": 6, "volunteers_matched": 19, "confidence_avg": 0.88,
        "created_at": "2020-06-01T10:00:00Z",
        "location": {"lat": 26.12, "lng": 85.39},
    },
    "ng3": {
        "id": "ng3", "name": "Mahila Shakti NGO", "type": "Livelihood",
        "district": "Sitamarhi", "state": "Bihar", "registration_no": "NGO/BH/2021/017",
        "email": "mahila@volunteeros.in", "contact": "+91-9823456789",
        "status": "Verified", "impact_score": 74.0, "needs_submitted": 5,
        "needs_resolved": 3, "volunteers_matched": 11, "confidence_avg": 0.85,
        "created_at": "2021-01-10T10:00:00Z",
        "location": {"lat": 26.59, "lng": 85.49},
    },
    "ng4": {
        "id": "ng4", "name": "Jal Jeevan Trust", "type": "Food Security",
        "district": "Samastipur", "state": "Bihar", "registration_no": "NGO/BH/2022/008",
        "email": "jal@volunteeros.in", "contact": "+91-9834567890",
        "status": "Pending", "impact_score": 61.0, "needs_submitted": 3,
        "needs_resolved": 1, "volunteers_matched": 4, "confidence_avg": 0.79,
        "created_at": "2022-04-20T10:00:00Z",
        "location": {"lat": 25.86, "lng": 85.78},
    },
}

@router.post("", summary="Register a new NGO")
async def create_ngo(payload: NGOCreate):
    ngo_id = "ng" + secrets.token_hex(4)
    ngo = {
        "id": ngo_id,
        **payload.dict(exclude={"password"}),
        "status": "Pending",
        "impact_score": 0.0,
        "needs_submitted": 0,
        "needs_resolved": 0,
        "volunteers_matched": 0,
        "confidence_avg": 0.0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    enc = EncryptionService.encrypt(ngo)
    ngo["enc_hash"] = enc["enc_hash"]
    _ngos[ngo_id] = ngo
    AuditLogger.log("WRITE", payload.email, f"ngos/{ngo_id}")
    return ngo

@router.get("", summary="List all NGOs (admin only)")
async def list_ngos():
    return list(_ngos.values())

@router.get("/{ngo_id}", summary="Get NGO by ID")
async def get_ngo(ngo_id: str):
    ngo = _ngos.get(ngo_id)
    if not ngo:
        raise HTTPException(404, f"NGO {ngo_id} not found")
    return ngo

@router.patch("/{ngo_id}/verify", summary="Admin: verify an NGO")
async def verify_ngo(ngo_id: str):
    ngo = _ngos.get(ngo_id)
    if not ngo:
        raise HTTPException(404, "NGO not found")
    ngo["status"] = "Verified"
    AuditLogger.log("VERIFY", "admin", f"ngos/{ngo_id}", "KMS")
    return {"id": ngo_id, "status": "Verified"}

@router.get("/{ngo_id}/analytics", summary="NGO analytics dashboard data")
async def ngo_analytics(ngo_id: str):
    ngo = _ngos.get(ngo_id)
    if not ngo:
        raise HTTPException(404, "NGO not found")
    score = RatingService.calculate_ngo_impact_score(
        ngo["needs_submitted"], ngo["needs_resolved"],
        ngo["confidence_avg"], ngo["status"] == "Verified"
    )
    ngo["impact_score"] = score
    return {
        "ngo_id": ngo_id,
        "impact_score": score,
        "needs_submitted": ngo["needs_submitted"],
        "needs_resolved": ngo["needs_resolved"],
        "resolution_rate": round(ngo["needs_resolved"] / max(ngo["needs_submitted"], 1) * 100, 1),
        "volunteers_matched": ngo["volunteers_matched"],
        "confidence_avg": ngo["confidence_avg"],
        "status": ngo["status"],
    }
