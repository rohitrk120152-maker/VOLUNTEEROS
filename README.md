# 🌿 VolunteerOS — Smart Resource Allocation for Social Impact

> **AI-powered volunteer coordination platform for NGOs in rural India**  
> Built with Gemini AI · Firebase · Google Maps · FastAPI · AES-256 Encryption

---

## 🏆 Hackathon Submission

**Theme:** Data-Driven Volunteer Coordination for Social Impact  
**SDGs Addressed:** 1 (No Poverty) · 3 (Good Health) · 4 (Education) · 10 (Reduced Inequalities) · 17 (Partnerships)  
**Region:** Bihar, India · Deployed on Google Cloud Run (asia-south1)

---

## 🚀 Live Demo

- **Frontend:** [Firebase Hosting URL]
- **Backend API:** [Cloud Run URL]
- **API Docs:** `/docs` (FastAPI auto-generated Swagger)

**Demo Credentials:**
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@volunteeros.in | demo1234 |
| NGO | aaroha@volunteeros.in | demo1234 |
| Volunteer | priya@volunteeros.in | demo1234 |

---

## 📁 Project Structure

```
volunteeros/
├── frontend/                  # Single-page application (Firebase Hosting)
│   ├── index.html             # Main entry point
│   ├── css/
│   │   └── styles.css         # Design system & component styles
│   ├── js/
│   │   ├── api.js             # All backend API calls
│   │   ├── auth.js            # Firebase Auth + role routing
│   │   ├── app.js             # App shell, navigation, sidebar
│   │   ├── admin.js           # Admin portal pages
│   │   ├── ngo.js             # NGO portal pages
│   │   └── volunteer.js       # Volunteer portal pages
│   └── pages/                 # Static page fragments (loaded dynamically)
│
├── backend/                   # FastAPI Python backend (Cloud Run)
│   ├── main.py                # App entry point, CORS, middleware
│   ├── requirements.txt       # Python dependencies
│   ├── Dockerfile             # Container config for Cloud Run
│   ├── .env.example           # Environment variable template
│   ├── models/
│   │   └── models.py          # Pydantic models for all 6 OOP classes
│   ├── routes/
│   │   ├── auth.py            # POST /auth/register, /login, /me
│   │   ├── ngos.py            # GET/POST /ngos, verify, analytics
│   │   ├── volunteers.py      # GET/POST /volunteers, rating, matches
│   │   ├── needs.py           # GET/POST /needs, status, map data
│   │   ├── uploads.py         # POST /upload/text, /upload/file
│   │   ├── matches.py         # POST /match, confirm, complete, rate
│   │   ├── alerts.py          # GET/PATCH /alerts, test trigger
│   │   └── analytics.py       # GET /analytics/summary, map, leaderboard
│   └── services/
│       ├── gemini_service.py   # Gemini 2.0 Flash: extraction + matching
│       ├── encryption_service.py # AES-256 + Cloud KMS
│       ├── alert_service.py   # FCM push notifications
│       ├── map_service.py     # GeoPoint utilities
│       └── rating_service.py  # Trust score + impact points
│
├── firebase.json              # Firebase Hosting + Firestore rules config
├── firestore.rules            # Role-based data isolation rules
├── firestore.indexes.json     # Composite indexes for efficient queries
└── docs/
    ├── architecture.md        # System design & OOP model
    ├── api.md                 # Full API reference
    └── deployment.md          # Step-by-step deployment guide
```

---

## 🧠 Core Features

### 1. AI Data Extraction (Gemini 2.0 Flash)
Upload raw field data in ANY format — WhatsApp dumps, handwritten notes, CSV, PDF, scanned images. Gemini automatically extracts structured `CommunityNeed` objects with category, priority, GeoPoint, families affected, required skills, confidence score, and fake-data detection.

### 2. Smart Volunteer Matching (Gemini Semantic Matching)
5-factor weighted scoring: skill alignment (35pt semantic match) · geographic proximity (25pt) · availability fit (20pt) · trust rating (12pt) · past experience (8pt). Returns ranked list with human-readable reasoning.

### 3. Real-Time Alert System
Critical needs trigger immediate FCM push notifications to all matching volunteers in-district. Escalates to neighboring districts after configurable timeout (default 2h).

### 4. Live Map Visualization (Google Maps JS API)
All needs (red/amber/blue pins) and volunteers (green markers) on interactive map. Heatmap overlay shows unresolved need density by district.

### 5. Trust & Feedback Loop
NGO rates volunteer 1–5 after every assignment → updates trust score in real-time → directly weights next Gemini matching prompt → system improves continuously with zero manual retraining.

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| AI Extraction | Gemini 2.0 Flash (`gemini-2.0-flash`) |
| AI Matching | Gemini 2.0 Flash (semantic scoring) |
| Database | Firebase Firestore |
| Auth | Firebase Authentication |
| Frontend Hosting | Firebase Hosting |
| Push Notifications | Firebase Cloud Messaging (FCM) |
| Backend | FastAPI (Python 3.11) |
| Backend Hosting | Google Cloud Run (asia-south1) |
| Maps | Google Maps JavaScript API |
| OCR | Cloud Vision API |
| Encryption Keys | Google Cloud KMS |
| Encryption | AES-256 (pycryptodome) |
| Transport | TLS 1.3 |

---

## ⚙️ Local Development Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- Firebase CLI (`npm install -g firebase-tools`)
- Google Cloud SDK

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Copy and fill environment variables
cp .env.example .env

# Run development server
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
# No build step needed — pure HTML/CSS/JS
# For local dev:
npx serve . -p 3000
# Or open index.html directly in browser
```

### Firebase Setup

```bash
firebase login
firebase init firestore
firebase deploy --only firestore:rules,firestore:indexes
```

---

## 🌍 Deployment

### Backend → Cloud Run

```bash
cd backend
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/volunteeros-api
gcloud run deploy volunteeros-api \
  --image gcr.io/YOUR_PROJECT_ID/volunteeros-api \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=...,FIREBASE_PROJECT_ID=...
```

### Frontend → Firebase Hosting

```bash
cd frontend
firebase deploy --only hosting
```

See `docs/deployment.md` for full step-by-step guide.

---

## 🔐 Security

- AES-256 encryption on every Firestore write
- Google Cloud KMS for key management
- TLS 1.3 on all API traffic
- Firestore security rules enforce strict role-based data isolation
- NGO data isolation: no NGO can read another NGO's records
- Immutable audit log for every database operation
- Gemini flags suspicious/duplicate submissions for human review

---

## 📊 OOP Data Model

| Class | Key Fields | Methods |
|-------|-----------|---------|
| `NGO` | name, type, location, verificationStatus, impactScore | uploadData(), getSurveys(), flagData() |
| `CommunityNeed` | category, priority, geoPoint, familiesAffected, skills, status, confidenceScore | getPriority(), assign(), resolve(), triggerAlert() |
| `Volunteer` | skills, location, trustRating, impactPoints, assignmentCount | getMatches(), updateRating(), getImpactPoints() |
| `SurveyData` | rawBlob, fileType, extractedNeeds, geminiSummary, confidenceScore | validate(), structurize(), flagAsSuspicious() |
| `MatchResult` | needId, volunteerId, matchScore, reasoning, rating | confirm(), reject(), complete(), submitRating() |
| `Alert` | triggerNeedId, alertType, recipients, channels, readReceipts | send(), markRead(), escalate() |

---

## 🤝 Team

Built for [Hackathon Name] · April 2026  
Contact: [your email]

---

## 📄 License

MIT License — see LICENSE file
