# VolunteerOS — Deployment Guide

## Prerequisites
- Google Cloud project created
- `gcloud` CLI authenticated
- Firebase CLI installed: `npm i -g firebase-tools`

## 1. Backend → Google Cloud Run

```bash
cd backend

# Build and push container
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/volunteeros-api

# Deploy to Cloud Run (asia-south1 = Mumbai for low latency)
gcloud run deploy volunteeros-api \
  --image gcr.io/YOUR_PROJECT_ID/volunteeros-api \
  --region asia-south1 \
  --allow-unauthenticated \
  --memory 512Mi \
  --set-env-vars GEMINI_API_KEY=AIzaSyC1bkTgnWiBFVmkBe_XjVS3Z9uUaNS_FPM \
  --set-env-vars FIREBASE_PROJECT_ID=YOUR_PROJECT_ID \
  --set-env-vars FCM_SERVER_KEY=YOUR_FCM_KEY
```

Copy the Cloud Run URL, then update `frontend/js/api.js` → `BASE_URL`.

## 2. Frontend → Firebase Hosting

```bash
firebase login
firebase use YOUR_PROJECT_ID
firebase deploy --only hosting
```

## 3. Firestore Setup

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

## 4. Cloud KMS (encryption keys)

```bash
gcloud kms keyrings create volunteeros-keys --location asia-south1
gcloud kms keys create firestore-encryption-key \
  --keyring volunteeros-keys \
  --location asia-south1 \
  --purpose encryption
```

## Demo Credentials
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@volunteeros.in | demo1234 |
| NGO | aaroha@volunteeros.in | demo1234 |
| Volunteer | priya@volunteeros.in | demo1234 |

## API Docs
After deploy: `https://YOUR_CLOUD_RUN_URL/docs`
