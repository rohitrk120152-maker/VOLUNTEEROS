# ═══════════════════════════════════════════════════════════
# VolunteerOS — Rating Service & Map Service
# ═══════════════════════════════════════════════════════════

from typing import List, Dict, Any
import math


# ══════════════════════════════════════════════════════════
# RATING SERVICE
# Updates trust score & impact points after every assignment
# ══════════════════════════════════════════════════════════

class RatingService:

    IMPACT_POINTS_PER_ASSIGNMENT = 10
    REVIEW_THRESHOLD = 3.0  # Trust below this → flag for review

    @staticmethod
    def update_trust_score(current_rating: float, current_count: int, new_rating: float) -> float:
        """
        Rolling weighted average — recent ratings weighted slightly higher.
        new_trust = (current_rating * count + new_rating * 1.2) / (count + 1.2)
        Clamped to [1.0, 5.0].
        """
        weighted_sum = current_rating * current_count + new_rating * 1.2
        new_count    = current_count + 1.2
        new_trust    = round(weighted_sum / new_count, 2)
        return max(1.0, min(5.0, new_trust))

    @staticmethod
    def calculate_impact_points(assignments: int, trust_rating: float) -> float:
        """
        Impact Points = assignments × base_points × trust_multiplier
        trust_multiplier = trust_rating / 5.0 (so 4.8 trust → 0.96 multiplier boost)
        """
        multiplier = trust_rating / 5.0
        points = assignments * RatingService.IMPACT_POINTS_PER_ASSIGNMENT * (0.5 + multiplier)
        return round(points, 1)

    @staticmethod
    def should_flag_volunteer(trust_rating: float) -> bool:
        return trust_rating < RatingService.REVIEW_THRESHOLD

    @staticmethod
    def calculate_ngo_impact_score(
        needs_submitted: int,
        needs_resolved: int,
        confidence_avg: float,
        is_verified: bool,
    ) -> float:
        """
        NGO Impact Score (0–100):
          35% resolution rate
          30% data quality (Gemini confidence avg)
          25% volume (needs submitted, capped at 50)
          10% verification bonus
        """
        resolution = (needs_resolved / max(needs_submitted, 1)) * 35
        quality    = confidence_avg * 30
        volume     = min(needs_submitted / 50, 1.0) * 25
        verify     = 10 if is_verified else 0
        score      = resolution + quality + volume + verify
        return round(min(score, 100), 1)


# ══════════════════════════════════════════════════════════
# MAP SERVICE
# Prepares GeoPoint data for Google Maps JS API
# ══════════════════════════════════════════════════════════

# Bihar district lat/lng reference (center points)
DISTRICT_COORDS = {
    "Patna":       (25.594095, 85.137566),
    "Vaishali":    (25.680000, 85.220000),
    "Muzaffarpur": (26.120000, 85.390000),
    "Darbhanga":   (26.175000, 85.910000),
    "Sitamarhi":   (26.590000, 85.490000),
    "Samastipur":  (25.860000, 85.780000),
    "Begusarai":   (25.420000, 86.130000),
    "Nalanda":     (25.120000, 85.450000),
    "Bhojpur":     (25.570000, 84.600000),
    "Gaya":        (24.790000, 84.990000),
    "Chapra":      (25.770000, 84.750000),
    "Madhubani":   (26.350000, 86.070000),
    "Motihari":    (26.648900, 84.917500),
    "Supaul":      (26.123700, 86.607600),
    "Bhagalpur":   (25.244000, 86.972000),
}

NEIGHBORING_DISTRICTS = {
    "Vaishali":    ["Muzaffarpur", "Patna", "Samastipur"],
    "Muzaffarpur": ["Vaishali", "Sitamarhi", "Darbhanga", "Samastipur"],
    "Darbhanga":   ["Muzaffarpur", "Madhubani", "Samastipur", "Sitamarhi"],
    "Sitamarhi":   ["Muzaffarpur", "Darbhanga", "Madhubani"],
    "Samastipur":  ["Vaishali", "Muzaffarpur", "Darbhanga", "Begusarai"],
    "Patna":       ["Vaishali", "Nalanda", "Bhojpur", "Chapra"],
}


class MapService:

    @staticmethod
    def get_district_coords(district: str) -> Dict[str, float]:
        coords = DISTRICT_COORDS.get(district, (25.5941, 85.1376))  # default: Patna
        return {"lat": coords[0], "lng": coords[1]}

    @staticmethod
    def get_neighboring_districts(district: str) -> List[str]:
        return NEIGHBORING_DISTRICTS.get(district, [])

    @staticmethod
    def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
        """Distance in km between two lat/lng points."""
        R = 6371
        dlat = math.radians(lat2 - lat1)
        dlng = math.radians(lng2 - lng1)
        a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng/2)**2
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
        return round(R * c, 1)

    @staticmethod
    def build_map_payload(needs: List[Dict], volunteers: List[Dict]) -> Dict:
        """Build the full map data payload for the frontend."""
        need_pins = [
            {
                "id":       n.get("id"),
                "type":     "need",
                "title":    n.get("title"),
                "priority": n.get("priority"),
                "status":   n.get("status"),
                "district": n.get("district"),
                "families": n.get("families_affected"),
                "lat":      n.get("lat") or MapService.get_district_coords(n.get("district","Patna"))["lat"],
                "lng":      n.get("lng") or MapService.get_district_coords(n.get("district","Patna"))["lng"],
            }
            for n in needs
        ]
        vol_pins = [
            {
                "id":       v.get("id"),
                "type":     "volunteer",
                "name":     v.get("name"),
                "district": v.get("district"),
                "trust":    v.get("trust_rating"),
                "lat":      v.get("lat") or MapService.get_district_coords(v.get("district","Patna"))["lat"],
                "lng":      v.get("lng") or MapService.get_district_coords(v.get("district","Patna"))["lng"],
            }
            for v in volunteers
        ]
        return {"needs": need_pins, "volunteers": vol_pins, "total": len(need_pins) + len(vol_pins)}

    @staticmethod
    def build_heatmap(needs: List[Dict]) -> List[Dict]:
        """Aggregate open need counts by district for heatmap layer."""
        counts: Dict[str, int] = {}
        for n in needs:
            if n.get("status") != "Resolved":
                d = n.get("district", "Unknown")
                counts[d] = counts.get(d, 0) + 1
        result = []
        for district, count in sorted(counts.items(), key=lambda x: -x[1]):
            coords = MapService.get_district_coords(district)
            result.append({"district": district, "count": count, **coords})
        return result
