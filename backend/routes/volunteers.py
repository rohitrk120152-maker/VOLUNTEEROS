# VolunteerOS — Volunteer Routes
from fastapi import APIRouter, HTTPException
from models.models import VolunteerCreate, VolunteerUpdate, RatingSubmit
from services.encryption_service import EncryptionService, AuditLogger
from services.rating_service import RatingService
from datetime import datetime, timezone
import secrets

router = APIRouter()

_volunteers: dict = {
    "v1": {"id":"v1","name":"Dr. Priya Sharma","email":"priya@volunteeros.in","district":"Vaishali","state":"Bihar","skills":["Doctor","First Aid","Medical Camp","Community Health"],"availability":"Full-time","languages":["Hindi","English"],"trust_rating":4.8,"assignment_count":23,"impact_points":312.0,"active":True,"rating_history":[],"created_at":"2021-06-01T10:00:00Z","lat":25.71,"lng":85.20},
    "v2": {"id":"v2","name":"Rakesh Kumar","email":"rakesh@volunteeros.in","district":"Muzaffarpur","state":"Bihar","skills":["Teacher","Hindi Literacy","Mathematics","Primary Education"],"availability":"Weekends","languages":["Hindi","Maithili"],"trust_rating":4.6,"assignment_count":18,"impact_points":241.0,"active":True,"rating_history":[],"created_at":"2021-08-10T10:00:00Z","lat":26.10,"lng":85.37},
    "v3": {"id":"v3","name":"Sunita Devi","email":"sunita@volunteeros.in","district":"Darbhanga","state":"Bihar","skills":["Food Handling","Logistics","First Aid","Distribution"],"availability":"Full-time","languages":["Hindi","Bhojpuri"],"trust_rating":4.9,"assignment_count":31,"impact_points":421.0,"active":True,"rating_history":[],"created_at":"2020-11-20T10:00:00Z","lat":26.15,"lng":85.89},
    "v4": {"id":"v4","name":"Amit Jha","email":"amit@volunteeros.in","district":"Samastipur","state":"Bihar","skills":["Civil Engineer","Water Purification","Project Management"],"availability":"Part-time","languages":["Hindi","English"],"trust_rating":4.4,"assignment_count":11,"impact_points":158.0,"active":True,"rating_history":[],"created_at":"2022-01-05T10:00:00Z","lat":25.88,"lng":85.76},
    "v5": {"id":"v5","name":"Meera Singh","email":"meera@volunteeros.in","district":"Sitamarhi","state":"Bihar","skills":["Tailoring","Microfinance","Women Empowerment","Vocational Training"],"availability":"Weekends","languages":["Hindi","Maithili"],"trust_rating":4.7,"assignment_count":15,"impact_points":198.0,"active":True,"rating_history":[],"created_at":"2022-03-12T10:00:00Z","lat":26.61,"lng":85.47},
}

@router.post("", summary="Register as a volunteer")
async def create_volunteer(payload: VolunteerCreate):
    vid = "v" + secrets.token_hex(4)
    vol = {"id":vid,**payload.dict(exclude={"password"}),"trust_rating":5.0,"assignment_count":0,"impact_points":0.0,"active":True,"rating_history":[],"created_at":datetime.now(timezone.utc).isoformat()}
    enc = EncryptionService.encrypt(vol)
    vol["enc_hash"] = enc["enc_hash"]
    _volunteers[vid] = vol
    AuditLogger.log("WRITE", payload.email, f"volunteers/{vid}")
    return vol

@router.get("", summary="List volunteers (with optional filters)")
async def list_volunteers(district: str = "", skill: str = ""):
    vols = list(_volunteers.values())
    if district: vols = [v for v in vols if v["district"].lower() == district.lower()]
    if skill:    vols = [v for v in vols if any(skill.lower() in s.lower() for s in v["skills"])]
    return vols

@router.get("/{vol_id}", summary="Get volunteer by ID")
async def get_volunteer(vol_id: str):
    v = _volunteers.get(vol_id)
    if not v: raise HTTPException(404, "Volunteer not found")
    return v

@router.patch("/{vol_id}", summary="Update volunteer profile")
async def update_volunteer(vol_id: str, payload: VolunteerUpdate):
    v = _volunteers.get(vol_id)
    if not v: raise HTTPException(404, "Volunteer not found")
    for k, val in payload.dict(exclude_none=True).items():
        v[k] = val
    AuditLogger.log("WRITE", v["email"], f"volunteers/{vol_id}")
    return v

@router.get("/{vol_id}/matches", summary="Get all assignments for volunteer")
async def get_assignments(vol_id: str):
    return {"volunteer_id": vol_id, "assignments": []}

@router.patch("/{vol_id}/rating", summary="Submit post-assignment NGO rating")
async def submit_rating(vol_id: str, payload: RatingSubmit):
    v = _volunteers.get(vol_id)
    if not v: raise HTTPException(404, "Volunteer not found")
    new_trust = RatingService.update_trust_score(v["trust_rating"], v["assignment_count"], payload.rating)
    v["trust_rating"] = new_trust
    v["assignment_count"] += 1
    v["impact_points"] = RatingService.calculate_impact_points(v["assignment_count"], new_trust)
    AuditLogger.log("RATE", "ngo", f"volunteers/{vol_id}", "AES-256")
    return {"volunteer_id": vol_id, "new_trust_rating": new_trust, "impact_points": v["impact_points"]}
