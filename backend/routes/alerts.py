# VolunteerOS — Alert Routes
from fastapi import APIRouter
from datetime import datetime, timezone
import secrets

router = APIRouter()

_alerts: list = [
    {"id":"a1","trigger_need_id":"n1","alert_type":"Critical","title":"Critical need: Medical camp — Hajipur","meta":"340 families · 4 volunteers pinged","recipient_ids":["v1","ng1"],"channels":["in-app","push"],"sent_at":"2026-04-24T14:32:00Z","read_by":[]},
    {"id":"a2","trigger_need_id":"n3","alert_type":"Critical","title":"Critical need: Food distribution — Darbhanga","meta":"580 families · 6 volunteers pinged","recipient_ids":["v3","ng1"],"channels":["in-app","push"],"sent_at":"2026-04-24T08:02:00Z","read_by":[]},
    {"id":"a3","trigger_need_id":"n6","alert_type":"Resolved","title":"Resolved: Disability support — Begusarai","meta":"NGO rated volunteer 4.8 · Trust updated","recipient_ids":["v1"],"channels":["in-app"],"sent_at":"2026-04-24T13:30:00Z","read_by":["v1"]},
    {"id":"a4","trigger_need_id":"ng4","alert_type":"Info","title":"New NGO pending: Jal Jeevan Trust","meta":"Registration submitted · Admin review needed","recipient_ids":["admin-001"],"channels":["in-app"],"sent_at":"2026-04-24T11:00:00Z","read_by":[]},
]

@router.get("", summary="List alerts for current user")
async def list_alerts(user_id: str = ""):
    if user_id:
        return [a for a in _alerts if user_id in a["recipient_ids"] or user_id == "admin-001"]
    return _alerts

@router.patch("/{alert_id}/read", summary="Mark alert as read")
async def mark_read(alert_id: str, user_id: str = ""):
    for a in _alerts:
        if a["id"] == alert_id:
            if user_id and user_id not in a["read_by"]:
                a["read_by"].append(user_id)
            return a
    return {"error": "Alert not found"}

@router.post("/test", summary="Trigger a test alert")
async def test_alert(payload: dict):
    alert = {
        "id": "a" + secrets.token_hex(4),
        "trigger_need_id": payload.get("need_id","test"),
        "alert_type": payload.get("type","Info"),
        "title": payload.get("title","Test alert"),
        "meta": "Test trigger from admin",
        "recipient_ids": payload.get("recipients",[]),
        "channels": ["in-app","push"],
        "sent_at": datetime.now(timezone.utc).isoformat(),
        "read_by": [],
    }
    _alerts.append(alert)
    return alert
