# ═══════════════════════════════════════════════════════════
# VolunteerOS — Pydantic Models (OOP Data Model)
# Six core classes: NGO, CommunityNeed, Volunteer,
#   SurveyData, MatchResult, Alert
# ═══════════════════════════════════════════════════════════

from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Literal
from datetime import datetime
from enum import Enum


# ── ENUMS ─────────────────────────────────────────────────

class NGOType(str, Enum):
    healthcare    = "Healthcare"
    education     = "Education"
    food_security = "Food Security"
    disaster      = "Disaster Relief"
    livelihood    = "Livelihood"
    multi         = "Multi-purpose"

class VerificationStatus(str, Enum):
    pending  = "Pending"
    verified = "Verified"
    flagged  = "Flagged"

class NeedCategory(str, Enum):
    healthcare    = "Healthcare"
    education     = "Education"
    food_security = "Food Security"
    livelihood    = "Livelihood"
    disaster      = "Disaster Relief"

class Priority(str, Enum):
    critical = "Critical"
    high     = "High"
    medium   = "Medium"
    low      = "Low"

class NeedStatus(str, Enum):
    open     = "Open"
    matched  = "Matched"
    resolved = "Resolved"

class Availability(str, Enum):
    full_time = "Full-time"
    part_time = "Part-time"
    weekends  = "Weekends"

class AlertType(str, Enum):
    critical = "Critical"
    high     = "High"
    resolved = "Resolved"
    info     = "Info"

class FileType(str, Enum):
    text  = "text"
    csv   = "csv"
    pdf   = "pdf"
    image = "image"
    excel = "excel"


# ── GEO POINT ─────────────────────────────────────────────

class GeoPoint(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)


# ══════════════════════════════════════════════════════════
# CLASS 1: NGO
# ══════════════════════════════════════════════════════════

class NGOBase(BaseModel):
    name:             str
    type:             NGOType
    district:         str
    state:            str = "Bihar"
    registration_no:  str
    email:            str
    contact:          str
    location:         Optional[GeoPoint] = None

class NGOCreate(NGOBase):
    password: str

class NGOUpdate(BaseModel):
    name:        Optional[str]       = None
    contact:     Optional[str]       = None
    location:    Optional[GeoPoint]  = None

class NGOResponse(NGOBase):
    id:                  str
    status:              VerificationStatus = VerificationStatus.pending
    impact_score:        float = 0.0
    needs_submitted:     int   = 0
    needs_resolved:      int   = 0
    volunteers_matched:  int   = 0
    confidence_avg:      float = 0.0
    created_at:          datetime

    class Config:
        use_enum_values = True


# ══════════════════════════════════════════════════════════
# CLASS 2: CommunityNeed
# ══════════════════════════════════════════════════════════

class NeedBase(BaseModel):
    title:            str
    category:         NeedCategory
    priority:         Priority
    district:         str
    state:            str = "Bihar"
    families_affected: int
    skills_required:  List[str]
    description:      str
    location:         Optional[GeoPoint] = None

class NeedCreate(NeedBase):
    ngo_id: str

class NeedUpdate(BaseModel):
    status:   Optional[NeedStatus] = None
    priority: Optional[Priority]   = None

class NeedResponse(NeedBase):
    id:               str
    ngo_id:           str
    ngo_name:         str
    status:           NeedStatus     = NeedStatus.open
    confidence_score: float          = 0.9
    alert_sent:       bool           = False
    enc_hash:         str            = ""
    created_at:       datetime

    class Config:
        use_enum_values = True


# ══════════════════════════════════════════════════════════
# CLASS 3: Volunteer
# ══════════════════════════════════════════════════════════

class RatingEntry(BaseModel):
    ngo:     str
    need:    str
    rating:  float = Field(..., ge=1, le=5)
    comment: Optional[str] = None
    date:    Optional[datetime] = None

class VolunteerBase(BaseModel):
    name:         str
    district:     str
    state:        str = "Bihar"
    skills:       List[str]
    availability: Availability
    languages:    List[str]
    location:     Optional[GeoPoint] = None

class VolunteerCreate(VolunteerBase):
    email:    str
    password: str

class VolunteerUpdate(BaseModel):
    skills:       Optional[List[str]] = None
    availability: Optional[Availability] = None
    languages:    Optional[List[str]]    = None
    location:     Optional[GeoPoint]     = None

class VolunteerResponse(VolunteerBase):
    id:             str
    email:          str
    trust_rating:   float = 5.0
    assignment_count: int = 0
    impact_points:  float = 0.0
    active:         bool  = True
    rating_history: List[RatingEntry] = []
    created_at:     datetime

    class Config:
        use_enum_values = True

class RatingSubmit(BaseModel):
    match_id: str
    rating:   float = Field(..., ge=1, le=5)
    comment:  Optional[str] = None


# ══════════════════════════════════════════════════════════
# CLASS 4: SurveyData
# ══════════════════════════════════════════════════════════

class SurveyDataResponse(BaseModel):
    id:               str
    ngo_id:           str
    raw_blob:         str
    file_type:        FileType
    extracted_needs:  List[dict]   = []
    gemini_summary:   str          = ""
    confidence_score: float        = 0.0
    is_fake:          bool         = False
    enc_hash:         str          = ""
    created_at:       datetime

    class Config:
        use_enum_values = True


# ══════════════════════════════════════════════════════════
# CLASS 5: MatchResult
# ══════════════════════════════════════════════════════════

class MatchRequest(BaseModel):
    need_id: str

class MatchConfirm(BaseModel):
    need_id:      str
    volunteer_id: str

class MatchComplete(BaseModel):
    match_id: str

class MatchRating(BaseModel):
    match_id: str
    rating:   float = Field(..., ge=1, le=5)
    comment:  Optional[str] = None

class MatchResultResponse(BaseModel):
    id:                str
    need_id:           str
    volunteer_id:      str
    match_score:       float
    gemini_reasoning:  str
    confirmed_at:      Optional[datetime] = None
    completed:         bool  = False
    ngo_rating:        Optional[float]    = None
    ngo_comment:       Optional[str]      = None

class MatchCandidate(BaseModel):
    volunteer_id:   str
    volunteer_name: str
    score:          float
    reason:         str
    trust_rating:   float
    district:       str
    availability:   str
    assignments:    int


# ══════════════════════════════════════════════════════════
# CLASS 6: Alert
# ══════════════════════════════════════════════════════════

class AlertResponse(BaseModel):
    id:               str
    trigger_need_id:  str
    alert_type:       AlertType
    recipient_ids:    List[str]
    channels:         List[str]
    sent_at:          datetime
    read_by:          List[str] = []

    class Config:
        use_enum_values = True


# ── AUTH MODELS ───────────────────────────────────────────

class LoginRequest(BaseModel):
    email:    str
    password: str
    role:     Literal["admin", "ngo", "volunteer"]

class TokenResponse(BaseModel):
    token:   str
    role:    str
    user_id: str
    name:    str


# ── ANALYTICS MODELS ──────────────────────────────────────

class PlatformSummary(BaseModel):
    total_ngos:          int
    verified_ngos:       int
    total_needs:         int
    open_needs:          int
    critical_needs:      int
    total_volunteers:    int
    active_volunteers:   int
    total_matches:       int
    resolution_rate:     float
    avg_trust_rating:    float
    avg_confidence:      float
    families_reached:    int
    avg_response_hours:  float
