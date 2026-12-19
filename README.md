# Sangath

Sangath is a multilingual, accessible digital assistance app for senior citizens. The repository contains an Expo mobile app and a FastAPI backend.

## Project structure

- `mobile/` — Expo, React Native, TypeScript app
- `backend/` — FastAPI API and SQLAlchemy data layer

## Backend quick start (Windows PowerShell)

```powershell
cd E:\Sangath\backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0
```

Open `http://127.0.0.1:8000/docs` for the generated OpenAPI UI or `http://127.0.0.1:8000/api/v1/health` for the service/database health check. Scheme routes include `GET /api/v1/schemes?q=pension`, `GET /api/v1/schemes?region=Maharashtra`, and `GET /api/v1/schemes/{scheme_id}`. Complaint routes include `POST /api/v1/complaints` and `GET /api/v1/complaints/{complaint_id}`.

SQLite is the local default. The scheme catalogue currently contains two reviewed starter entries with myScheme source links; it searches this catalogue and does not scrape myScheme or refresh automatically. Complaint records are saved only to Sangath's local demo database; they are not submitted to a government department. Complaint history in the mobile app is limited to the current session, while an individual record can be looked up by its reference ID. For Expo Go, copy `mobile/.env.example` to `mobile/.env.local`, replace the sample host with this computer's LAN IPv4 address, then reload the app. Do not put API keys in the mobile app or commit `.env` files.
