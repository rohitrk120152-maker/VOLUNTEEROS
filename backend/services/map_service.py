"""
map_service.py — GeoPoint utilities for VolunteerOS
Handles distance calculation, district mapping, and location helpers.
"""

import math
from typing import Optional


class MapService:

    # Approximate district centers for Bihar (lat, lng)
    BIHAR_DISTRICTS = {
        "patna":        (25.5941, 85.1376),
        "gaya":         (24.7955, 85.0002),
        "muzaffarpur":  (26.1197, 85.3910),
        "bhagalpur":    (25.2425, 87.0079),
        "darbhanga":    (26.1542, 85.8918),
        "purnia":       (25.7771, 87.4753),
        "begusarai":    (25.4182, 86.1272),
        "nalanda":      (25.1372, 85.4440),
        "vaishali":     (25.7043, 85.1490),
        "saran":        (25.9167, 84.7500),
        "siwan":        (26.2200, 84.3600),
        "gopalganj":    (26.4700, 84.4300),
        "sitamarhi":    (26.5900, 85.4800),
        "madhubani":    (26.3500, 86.0700),
        "samastipur":   (25.8700, 85.7800),
        "munger":       (25.3700, 86.4700),
        "jamui":        (24.9300, 86.2200),
        "banka":        (24.8800, 86.9200),
        "khagaria":     (25.5000, 86.4700),
        "supaul":       (26.1200, 86.6000),
        "madhepura":    (25.9200, 86.7900),
        "saharsa":      (25.8800, 86.6000),
        "araria":       (26.1500, 87.5200),
        "kishanganj":   (26.1000, 87.9400),
        "katihar":      (25.5400, 87.5700),
        "east champaran": (26.6500, 84.9200),
        "west champaran": (27.0000, 84.5000),
        "sheohar":      (26.5200, 85.2900),
        "rohtas":       (24.9500, 83.8000),
        "kaimur":       (25.0400, 83.5900),
        "aurangabad":   (24.7500, 84.3700),
        "jehanabad":    (25.2100, 84.9900),
        "arwal":        (25.2500, 84.6800),
        "nawada":       (24.8800, 85.5400),
        "lakhisarai":   (25.1600, 86.0900),
        "sheikhpura":   (25.1400, 85.8500),
        "buxar":        (25.5600, 83.9800),
        "bhojpur":      (25.5500, 84.6000),
    }

    @staticmethod
    def haversine_distance(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
        """
        Returns distance in kilometers between two coordinates
        using the Haversine formula.
        """
        R = 6371  # Earth radius in km
        phi1, phi2 = math.radians(lat1), math.radians(lat2)
        d_phi = math.radians(lat2 - lat1)
        d_lambda = math.radians(lng2 - lng1)

        a = math.sin(d_phi / 2) ** 2 + \
            math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2

        return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    @staticmethod
    def get_district_center(district: str) -> Optional[tuple]:
        """
        Returns (lat, lng) for a Bihar district name.
        Returns None if district not found.
        """
        return MapService.BIHAR_DISTRICTS.get(district.lower().strip())

    @staticmethod
    def get_nearby_districts(district: str, radius_km: float = 100) -> list[str]:
        """
        Returns list of district names within radius_km of the given district.
        Used for alert escalation when no volunteer found in home district.
        """
        center = MapService.get_district_center(district)
        if not center:
            return []

        nearby = []
        for name, (lat, lng) in MapService.BIHAR_DISTRICTS.items():
            if name == district.lower().strip():
                continue
            dist = MapService.haversine_distance(center[0], center[1], lat, lng)
            if dist <= radius_km:
                nearby.append(name)

        return nearby

    @staticmethod
    def proximity_score(volunteer_lat: float, volunteer_lng: float,
                        need_lat: float, need_lng: float,
                        max_km: float = 200) -> float:
        """
        Returns a proximity score 0–25 (max 25 points as per matching weights).
        Closer = higher score. Beyond max_km = 0.
        """
        dist = MapService.haversine_distance(volunteer_lat, volunteer_lng, need_lat, need_lng)
        if dist >= max_km:
            return 0.0
        return round(25 * (1 - dist / max_km), 2)

    @staticmethod
    def geopoint_to_dict(lat: float, lng: float) -> dict:
        """Converts lat/lng to a Firestore-compatible GeoPoint dict."""
        return {"latitude": lat, "longitude": lng}

    @staticmethod
    def dict_to_geopoint(data: dict) -> tuple:
        """Extracts (lat, lng) from a Firestore GeoPoint dict."""
        return data.get("latitude", 0.0), data.get("longitude", 0.0)

    @staticmethod
    def is_valid_coordinates(lat: float, lng: float) -> bool:
        """Basic validation for coordinates within Bihar/India range."""
        return (23.0 <= lat <= 28.0) and (82.0 <= lng <= 89.0)
