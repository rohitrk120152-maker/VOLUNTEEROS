# VolunteerOS — Auth Routes
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from models.models import LoginRequest, TokenResponse
from services.encryption_service import AuditLogger
import os, hashlib, secrets, json
from datetime import datetime, timezone

router = APIRouter()
security = HTTPBearer(auto_error=False)

# Demo users — replace with Firebase Auth in production
DEMO_USERS = {
    "admin@volunteeros.in":    {"password": "demo1234", "role": "admin",     "id": "admin-001",  "name": "Platform Admin"},
    "aaroha@volunteeros.in":   {"password": "demo1234", "role": "ngo",       "id": "ng1",        "name": "Aaroha Foundation"},
    "priya@volunteeros.in":    {"password": "demo1234", "role": "volunteer", "id": "v1",         "name": "Dr. Priya Sharma"},
    "shiksha@volunteeros.in":  {"password": "demo1234", "role": "ngo",       "id": "ng2",        "name": "Shiksha Setu"},
    "sunita@volunteeros.in":   {"password": "demo1234", "role": "volunteer", "id": "v3",         "name": "Sunita Devi"},
}

_active_tokens: dict = {}

@router.post("/register", summary="Register new user (NGO or Volunteer)")
async def register(payload: dict):
    """
    Register a new NGO or Volunteer.
    In production: creates Firebase Auth user + Firestore record.
    """
    email = payload.get("email", "").lower()
    role  = payload.get("role")
    if not email or not role:
        raise HTTPException(400, "email and role required")
    token = secrets.token_hex(32)
    _active_tokens[token] = {"email": email, "role": role, "id": "new-" + secrets.token_hex(8)}
    AuditLogger.log("REGISTER", email, f"{role}s/new", "JWT")
    return {"token": token, "role": role, "user_id": _active_tokens[token]["id"], "name": email.split("@")[0]}

@router.post("/login", response_model=TokenResponse, summary="Login and get JWT token")
async def login(body: LoginRequest):
    user = DEMO_USERS.get(body.email.lower())
    if not user or user["password"] != body.password:
        raise HTTPException(401, "Invalid email or password")
    if user["role"] != body.role:
        raise HTTPException(403, f"This account is not a {body.role}")
    token = secrets.token_hex(32)
    _active_tokens[token] = {"email": body.email, "role": user["role"], "id": user["id"]}
    AuditLogger.log("LOGIN", body.email, f"auth/session", "JWT")
    return TokenResponse(token=token, role=user["role"], user_id=user["id"], name=user["name"])

@router.get("/me", summary="Get current user info")
async def me(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(401, "Not authenticated")
    data = _active_tokens.get(credentials.credentials)
    if not data:
        raise HTTPException(401, "Invalid or expired token")
    return data
