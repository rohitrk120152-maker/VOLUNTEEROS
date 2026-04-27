# VolunteerOS — Match Routes
from fastapi import APIRouter, HTTPException
from models.models import MatchRequest, MatchConfirm, MatchComplete, MatchRating
from services.gemini_service import GeminiService
from services.encryption_service import EncryptionService, AuditLogger
from services.rating_service import RatingService
from routes.needs import _needs
from routes.volunteers import _volunteers
from datetime import datetime, timezone
import secrets

router = APIRouter()
_matches: dict = {}

@router.post("", summary="Run Gemini AI matching for a need")
async def run_match(payload: MatchRequest):
    need = _needs.get(payload.need_id)
    if not need:
        raise HTTPException(404, "Need not found")

    active_vols = [v for v in _volunteers.values() if v.get("active")]
    vol_list = [{"id":v["id"],"name":v["name"],"skills":v["skills"],"district":v["district"],"trust":v["trust_rating"],"assignments":v["assignment_count"],"availability":v["availability"]} for v in active_vols]

    matches = await GeminiService.match_volunteers(need, vol_list)

    AuditLogger.log("MATCH", need["ngo_id"], f"needs/{payload.need_id}")
    return {"need_id": payload.need_id, "matches": matches, "total": len(matches)}

@router.post("/confirm", summary="Confirm a volunteer-need match")
async def confirm_match(payload: MatchConfirm):
    need = _needs.get(payload.need_id)
    vol  = _volunteers.get(payload.volunteer_id)
    if not need: raise HTTPException(404, "Need not found")
    if not vol:  raise HTTPException(404, "Volunteer not found")

    match_id = "m" + secrets.token_hex(4)
    match = {
        "id": match_id,
        "need_id": payload.need_id,
        "volunteer_id": payload.volunteer_id,
        "match_score": 0,
        "gemini_reasoning": "Confirmed by NGO coordinator",
        "confirmed_at": datetime.now(timezone.utc).isoformat(),
        "completed": False,
        "ngo_rating": None,
    }
    enc = EncryptionService.encrypt(match)
    match["enc_hash"] = enc["enc_hash"]
    _matches[match_id] = match
    need["status"] = "Matched"

    AuditLogger.log("MATCH", need["ngo_id"], f"matches/{match_id}")
    return match

@router.post("/complete", summary="Mark a match/assignment as complete")
async def complete_match(payload: MatchComplete):
    m = _matches.get(payload.match_id)
    if not m: raise HTTPException(404, "Match not found")
    m["completed"] = True
    need = _needs.get(m["need_id"])
    if need: need["status"] = "Resolved"
    AuditLogger.log("WRITE", "volunteer", f"matches/{payload.match_id}")
    return m

@router.post("/rate", summary="NGO submits post-completion volunteer rating")
async def rate_match(payload: MatchRating):
    m = _matches.get(payload.match_id)
    if not m: raise HTTPException(404, "Match not found")
    m["ngo_rating"]  = payload.rating
    m["ngo_comment"] = payload.comment

    vol = _volunteers.get(m["volunteer_id"])
    if vol:
        new_trust = RatingService.update_trust_score(vol["trust_rating"], vol["assignment_count"], payload.rating)
        vol["trust_rating"]    = new_trust
        vol["assignment_count"] += 1
        vol["impact_points"]   = RatingService.calculate_impact_points(vol["assignment_count"], new_trust)
        vol.setdefault("rating_history", []).append({"rating": payload.rating, "comment": payload.comment, "date": datetime.now(timezone.utc).isoformat()})

    AuditLogger.log("RATE", "ngo", f"matches/{payload.match_id}")
    return {"match_id": payload.match_id, "rating": payload.rating, "new_trust": vol["trust_rating"] if vol else None}
