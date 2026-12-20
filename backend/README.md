# Sangath Backend

FastAPI backend for the Sangath mobile app.

## Setup

Use Python 3.11 as the development baseline.

```powershell
cd E:\Sangath\backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0
```

The default database is SQLite at `backend/sangath.db`. Override it with `DATABASE_URL` in the local `.env` file. `CORS_ORIGINS` is a JSON array, for example `["http://localhost:8081"]`.

## API

- `GET /api/v1/health` checks the API and database connection.
- `GET /api/v1/schemes?q=pension` searches English and Hindi scheme names and descriptions.
- `GET /api/v1/schemes?region=Maharashtra` filters by region.
- `GET /api/v1/schemes/{scheme_id}` returns scheme details and its official source link.
- `POST /api/v1/complaints` creates a record in the Sangath demo database.
- `GET /api/v1/complaints/{complaint_id}` retrieves a record by its generated reference ID.
- `/docs` provides the generated OpenAPI interface.
- `/openapi.json` serves the OpenAPI schema.

The scheme API currently searches two reviewed starter records sourced from myScheme listings. It does not scrape that portal or refresh records automatically. Complaints are stored in the local demo database and are not submitted to a government department. The mobile app keeps its recent-complaint list in memory for the current session; records can be retrieved by reference ID. The mobile app uses `EXPO_PUBLIC_API_URL` when configured and falls back to its local demo behavior if the backend cannot be reached.

Development table creation uses SQLAlchemy `create_all`; add database migrations before production use. Never commit `.env` files or place service credentials in the mobile app. Error responses omit submitted values, and logs should not include complaint contents or other personal data.

## Assistant pipeline (development)

- `POST /api/v1/assistant/prepare` applies local, request-scoped redaction and returns a preview. It does not call an LLM.
- `POST /api/v1/assistant/voice/prepare` runs Whisper locally on the Sangath backend, then returns the redacted transcript preview. Audio is kept in a temporary file and deleted after transcription.
- `POST /api/v1/assistant/respond` consumes the one-time preview approval and sends only the previewed, redacted text to Gemini. Responses restore matching placeholders in backend memory; the mapping is not stored in the database or logs.
- `POST /api/v1/assistant/document/prepare` extracts PDF/image text locally and returns a redacted text preview. The original image/PDF is never sent to Gemini.
- `DELETE /api/v1/assistant/prepare/{approval_id}` discards an unused preview.

Configure `GEMINI_API_KEY` only in the backend `.env`. The current local filter covers common Indian identifiers (Aadhaar-like numbers, PAN, phone, email, IFSC, PIN, labelled name/address/account fields, and common DOB formats); it is not a guarantee that all personal or sensitive information is found. The app must show the exact sanitized preview and require an explicit per-message confirmation. Users must not send sensitive health, financial, legal, or confidential content to Gemini's free tier. Uploaded images/documents must be OCR-processed locally and their extracted text reviewed/redacted before any LLM use; raw files must never be sent to Gemini. Conversation and placeholder maps are ephemeral in-memory state.

Gemini free-tier eligibility and quotas depend on the Google AI Studio project. Free-tier terms allow content to be used to improve services and reviewed by humans; review the current provider terms before real-user deployment. Free web-search grounding is not included in the selected model's free tier, so scheme answers currently use only Sangath's curated local catalogue.
