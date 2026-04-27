# ═══════════════════════════════════════════════════════════
# VolunteerOS — FastAPI Backend Entry Point
# Deployed on Google Cloud Run (asia-south1)
# ═══════════════════════════════════════════════════════════

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import os

from routes.auth import router as auth_router
from routes.ngos import router as ngos_router
from routes.volunteers import router as volunteers_router
from routes.needs import router as needs_router
from routes.uploads import router as uploads_router
from routes.matches import router as matches_router
from routes.alerts import router as alerts_router
from routes.analytics import router as analytics_router

app = FastAPI(
    title="VolunteerOS API",
    description="AI-powered volunteer coordination for NGOs in rural India",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# ── CORS ──────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://volunteeros-app.web.app",
        "https://volunteeros-app.firebaseapp.com",
        "http://localhost:3000",
        "http://127.0.0.1:5500",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── ROUTERS ───────────────────────────────────────────────
app.include_router(auth_router,       prefix="/auth",       tags=["Auth"])
app.include_router(ngos_router,       prefix="/ngos",       tags=["NGOs"])
app.include_router(volunteers_router, prefix="/volunteers",  tags=["Volunteers"])
app.include_router(needs_router,      prefix="/needs",       tags=["Needs"])
app.include_router(uploads_router,    prefix="/upload",      tags=["Uploads"])
app.include_router(matches_router,    prefix="/match",       tags=["Matches"])
app.include_router(alerts_router,     prefix="/alerts",      tags=["Alerts"])
app.include_router(analytics_router,  prefix="/analytics",   tags=["Analytics"])

# ── HEALTH CHECK ──────────────────────────────────────────
@app.get("/", tags=["Health"])
async def root():
    return {
        "service": "VolunteerOS API",
        "status": "running",
        "version": "1.0.0",
        "region": "asia-south1",
        "docs": "/docs"
    }

@app.get("/health", tags=["Health"])
async def health():
    return {"status": "ok"}

# ── GLOBAL ERROR HANDLER ──────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc), "path": str(request.url)}
    )

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
