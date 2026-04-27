# VolunteerOS — Needs Routes
from fastapi import APIRouter, HTTPException
from models.models import NeedCreate, NeedUpdate
from services.encryption_service import EncryptionService, AuditLogger
from services.alert_service import AlertService
from services.map_service import MapService
from datetime import datetime, timezone
import secrets

router = APIRouter()

_needs: dict = {
    "n1": {"id":"n1","title":"Medical camp needed — Hajipur block","category":"Healthcare","priority":"Critical","district":"Vaishali","state":"Bihar","families_affected":340,"skills_required":["Doctor","Nurse","First Aid","Medical Camp"],"description":"Outbreak of suspected cholera affecting 340+ families. No medical facility within 50km. Urgent intervention required.","status":"Open","ngo_id":"ng1","ngo_name":"Aaroha Foundation","confidence_score":0.94,"alert_sent":True,"enc_hash":"AES256::f3a9b2c1...","created_at":"2026-04-24T11:32:00Z","lat":25.68,"lng":85.22},
    "n2": {"id":"n2","title":"Primary school teachers — Muzaffarpur block B","category":"Education","priority":"High","district":"Muzaffarpur","state":"Bihar","families_affected":120,"skills_required":["Teacher","Hindi Literacy","Primary Education"],"description":"3 villages with 120 school-age children and no functioning primary school for 8 months post-flood.","status":"Matched","ngo_id":"ng2","ngo_name":"Shiksha Setu","confidence_score":0.89,"alert_sent":False,"enc_hash":"AES256::a1b2c3d4...","created_at":"2026-04-23T09:15:00Z","lat":26.12,"lng":85.39},
    "n3": {"id":"n3","title":"Emergency food distribution — Darbhanga flood victims","category":"Food Security","priority":"Critical","district":"Darbhanga","state":"Bihar","families_affected":580,"skills_required":["Logistics","Food Handling","Coordination"],"description":"Post-flood emergency: 580 families need food ration distribution for minimum 3 weeks. No road access to 2 villages.","status":"Open","ngo_id":"ng1","ngo_name":"Aaroha Foundation","confidence_score":0.97,"alert_sent":True,"enc_hash":"AES256::e5f6a7b8...","created_at":"2026-04-24T08:02:00Z","lat":26.18,"lng":85.91},
    "n4": {"id":"n4","title":"Women's livelihood skill training — Sitamarhi","category":"Livelihood","priority":"Medium","district":"Sitamarhi","state":"Bihar","families_affected":45,"skills_required":["Tailoring","Microfinance","Women Empowerment"],"description":"45 women seeking vocational training in tailoring and access to microcredit schemes for income generation.","status":"Open","ngo_id":"ng3","ngo_name":"Mahila Shakti NGO","confidence_score":0.82,"alert_sent":False,"enc_hash":"AES256::c9d0e1f2...","created_at":"2026-04-22T14:20:00Z","lat":26.59,"lng":85.49},
    "n5": {"id":"n5","title":"Clean water access — Samastipur rural","category":"Food Security","priority":"High","district":"Samastipur","state":"Bihar","families_affected":200,"skills_required":["Water Purification","Civil Engineer","Community Health"],"description":"200 families using contaminated water source. Need portable filtration units installed and water safety education.","status":"Open","ngo_id":"ng4","ngo_name":"Jal Jeevan Trust","confidence_score":0.91,"alert_sent":False,"enc_hash":"AES256::b3c4d5e6...","created_at":"2026-04-23T16:45:00Z","lat":25.86,"lng":85.78},
    "n6": {"id":"n6","title":"Disability rehabilitation support — Begusarai","category":"Healthcare","priority":"Medium","district":"Begusarai","state":"Bihar","families_affected":28,"skills_required":["Physiotherapy","Disability Support","Counselling"],"description":"28 persons with disability in 4 villages needing physiotherapy and assistive device access.","status":"Resolved","ngo_id":"ng1","ngo_name":"Aaroha Foundation","confidence_score":0.87,"alert_sent":False,"enc_hash":"AES256::f7a8b9c0...","created_at":"2026-04-20T10:00:00Z","lat":25.42,"lng":86.13},
}

@router.post("", summary="Create a need manually")
async def create_need(payload: NeedCreate):
    need_id = "n" + secrets.token_hex(4)
    need = {"id": need_id, **payload.dict(), "ngo_name": "Aaroha Foundation", "status": "Open", "confidence_score": 0.85, "alert_sent": False, "created_at": datetime.now(timezone.utc).isoformat()}
    enc = EncryptionService.encrypt(need)
    need["enc_hash"] = enc["enc_hash"]
    _needs[need_id] = need
    if need["priority"] in ("Critical", "High"):
        need["alert_sent"] = True
    AuditLogger.log("WRITE", payload.ngo_id, f"needs/{need_id}")
    return need

@router.get("", summary="List needs with optional filters")
async def list_needs(status: str = "", category: str = "", priority: str = "", ngo_id: str = "", district: str = ""):
    needs = list(_needs.values())
    if status:   needs = [n for n in needs if n["status"] == status]
    if category: needs = [n for n in needs if n["category"] == category]
    if priority: needs = [n for n in needs if n["priority"] == priority]
    if ngo_id:   needs = [n for n in needs if n["ngo_id"] == ngo_id]
    if district: needs = [n for n in needs if n["district"].lower() == district.lower()]
    order = {"Critical":0,"High":1,"Medium":2,"Low":3}
    needs.sort(key=lambda n: order.get(n["priority"], 4))
    return needs

@router.get("/map", summary="Get all needs with GeoPoints for map rendering")
async def needs_map():
    return [{"id":n["id"],"title":n["title"],"priority":n["priority"],"status":n["status"],"district":n["district"],"lat":n.get("lat"),"lng":n.get("lng")} for n in _needs.values()]

@router.get("/{need_id}", summary="Get a single need")
async def get_need(need_id: str):
    n = _needs.get(need_id)
    if not n: raise HTTPException(404, "Need not found")
    return n

@router.patch("/{need_id}/status", summary="Update need status")
async def update_status(need_id: str, payload: NeedUpdate):
    n = _needs.get(need_id)
    if not n: raise HTTPException(404, "Need not found")
    if payload.status: n["status"] = payload.status
    AuditLogger.log("WRITE", "system", f"needs/{need_id}")
    return n
