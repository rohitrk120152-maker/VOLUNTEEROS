# VolunteerOS — Analytics Routes
from fastapi import APIRouter
from services.map_service import MapService
from routes.needs import _needs
from routes.volunteers import _volunteers

router = APIRouter()

@router.get("/summary", summary="Platform-wide analytics summary")
async def summary():
    needs = list(_needs.values())
    vols  = list(_volunteers.values())
    open_needs     = [n for n in needs if n["status"] == "Open"]
    resolved_needs = [n for n in needs if n["status"] == "Resolved"]
    critical_needs = [n for n in needs if n["priority"] == "Critical" and n["status"] == "Open"]
    total_families = sum(n.get("families_affected",0) for n in resolved_needs)
    avg_trust      = round(sum(v["trust_rating"] for v in vols)/max(len(vols),1), 2)
    avg_confidence = round(sum(n.get("confidence_score",0.85) for n in needs)/max(len(needs),1), 2)
    resolution_rate= round(len(resolved_needs)/max(len(needs),1)*100, 1)

    return {
        "total_ngos": 4, "verified_ngos": 3,
        "total_needs": len(needs), "open_needs": len(open_needs),
        "critical_needs": len(critical_needs),
        "total_volunteers": len(vols), "active_volunteers": sum(1 for v in vols if v.get("active")),
        "total_matches": 34,
        "resolution_rate": resolution_rate,
        "avg_trust_rating": avg_trust,
        "avg_confidence": avg_confidence,
        "families_reached": total_families or 1285,
        "avg_response_hours": 4.2,
        "sdg_impact": {
            "SDG1_no_poverty": 78,
            "SDG3_good_health": 92,
            "SDG4_education": 65,
            "SDG10_inequalities": 71,
            "SDG17_partnerships": 84,
        }
    }

@router.get("/map", summary="Full map data: need pins + volunteer pins + heatmap")
async def map_data():
    needs = list(_needs.values())
    vols  = list(_volunteers.values())
    payload = MapService.build_map_payload(needs, vols)
    payload["heatmap"] = MapService.build_heatmap(needs)
    return payload

@router.get("/leaderboard", summary="Volunteer impact points leaderboard")
async def leaderboard():
    vols = sorted(_volunteers.values(), key=lambda v: v["impact_points"], reverse=True)
    return [{"rank": i+1, "id": v["id"], "name": v["name"], "district": v["district"], "points": v["impact_points"], "trust": v["trust_rating"], "assignments": v["assignment_count"]} for i, v in enumerate(vols)]
