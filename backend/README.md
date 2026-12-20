# Sangath Backend

FastAPI service used by the Sangath Expo app. Routes are mounted below `/api/v1`. The backend contains the scheme and complaint database layer, assistant orchestration, privacy preparation, BHASHINI adapters, and local document text extraction/OCR.

## Run locally (Windows PowerShell)

```powershell
cd E:\Sangath\backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
notepad .env
```

Put provider credentials and BHASHINI service settings in `.env` (see [configuration](#configuration)). Then start the API:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open `http://127.0.0.1:8000/docs` for the generated API reference, or `http://127.0.0.1:8000/api/v1/health` to check the API and database. Binding to `0.0.0.0` lets a phone on the same Wi-Fi access the computer; Windows Firewall must allow port 8000.

Image and scanned-PDF OCR uses the Python packages in `requirements.txt` plus the external Tesseract OCR executable with English and Hindi (`eng+hin`) trained data available on PATH. Text-readable PDFs can be extracted without invoking Tesseract. If Tesseract is missing for an image or scanned page, document preparation returns a service error.

## Backend layout

- `app/main.py` — FastAPI app, CORS, startup initialization, and error handlers
- `app/api/routes/` — health, schemes, complaints, and assistant endpoints
- `app/schemas/` — request and response validation
- `app/models/` and `app/db/` — SQLAlchemy models, engine, and sessions
- `app/services/assistant_service.py` — preview state, model selection, intent handling, and response construction
- `app/services/privacy_filter.py` — local sensitive-context checks and placeholder redaction
- `app/services/bhashini.py` — BHASHINI Dhruva ASR/TTS and ULCA service discovery
- `app/services/document_ocr.py` — PDF text extraction and local image/scanned-page OCR
- `app/services/scheme_catalog.py` — seeded starter catalogue

On startup, development initialization uses SQLAlchemy `create_all` and inserts missing starter scheme records without overwriting existing records. There is no migration system yet.

## Main API routes

All paths below include the `/api/v1` prefix.

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/health` | Checks API and database connectivity |
| GET | `/schemes?q=...&region=...` | Searches/filters the local catalogue |
| GET | `/schemes/{scheme_id}` | Returns one localized scheme record |
| POST | `/complaints` | Saves a Sangath demo complaint and returns its reference |
| GET | `/complaints/{complaint_id}` | Retrieves a demo complaint by reference |
| POST | `/assistant/prepare` | Locally checks/redacts typed text and history; returns a preview and approval ID |
| POST | `/assistant/voice/prepare` | Sends uploaded audio to BHASHINI ASR, then prepares the transcript |
| POST | `/assistant/document/prepare` | Extracts document text locally, then prepares a redacted text preview |
| POST | `/assistant/respond` | Consumes an approval ID once and generates an assistant response |
| DELETE | `/assistant/prepare/{approval_id}` | Discards an unused preview |
| POST | `/assistant/speech` | Sends eligible reply text to BHASHINI TTS and returns WAV audio |

The generated OpenAPI UI is at `/docs`; the schema is at `/openapi.json`.

## Assistant and privacy flow

### Text and document requests

1. The app calls `POST /assistant/prepare` with text, language, and up to eight recent turns. For a document, it first calls `/assistant/document/prepare`; the question and extracted text enter the same preparation function.
2. The backend checks recognized personal medical, financial, or legal context. If a match is found, it blocks preparation. Otherwise it replaces recognized identifiers and labelled values with opaque, random placeholders.
3. The backend returns the redacted message/history preview and a one-use approval ID. Preparation itself does not call an LLM.
4. After approval, the app sends the ID to `/assistant/respond`. The backend consumes the pending request once, rejects missing/expired approvals, sends the stored redacted text to the configured LLM, and restores placeholder values in the reply inside the backend process.

The pending request, raw-to-placeholder reverse map, and (for voice) original transcript are held in an in-process dictionary for five minutes. They are not stored in the database. A restart clears pending approvals. This is suitable for the current local MVP, not a multi-worker or production deployment.

The current patterns cover common structured values such as Aadhaar-like 12-digit numbers, PAN, voter ID, email, Indian phone, IFSC, UPI, PIN, and common date-of-birth formats, plus some labelled name/address/account/age/income values. Matching is best-effort: wording, OCR errors, languages, and identifiers outside the patterns can be missed. The medical/financial/legal blocker is also pattern-based and is not a full content-safety system. Do not describe this layer as complete anonymization.

### Voice

`/assistant/voice/prepare` accepts supported audio formats up to 8 MB. It chooses an explicit configured ASR service ID or discovers a language-specific service through BHASHINI ULCA when discovery credentials are configured. It sends the audio bytes, language, format, sample rate, service ID, and inference authorization to the BHASHINI inference endpoint. The returned transcript enters the same privacy preparation flow as text.

In the current mobile implementation, the app submits the returned approval ID automatically after transcription. The backend provides a redacted preview, but the mobile voice flow does not show a separate exact-transcript approval screen yet. This differs from typed and document requests, whose preview is presented before the LLM request.

For `POST /assistant/speech`, the backend refuses text that matches the personal-context blocker or redaction patterns. Eligible text is sent to BHASHINI TTS; the endpoint returns WAV audio with `Cache-Control: no-store`. The app can fall back to on-device speech if backend speech is unavailable or blocked.

### Document upload

The backend accepts PDF, JPEG, PNG, and WebP uploads up to 8 MB. PDFs are limited to five pages and extracted text to 5,500 characters. Text-readable PDF pages use PyMuPDF; images and scanned pages use Pillow/pytesseract with Tesseract. Uploaded bytes are processed for extraction by the backend; the LLM request is built from extracted text after redaction and approval, not from the binary file. The assistant does not verify document authenticity.

## LLM provider selection

Provider requests are made from the backend with `httpx`; API keys are never required by the mobile client. With the default `LLM_PROVIDER=gemini` and a Gemini key, Gemini is tried first. If it errors, configured Grok and then Groq credentials can be tried as fallbacks. Grok can use `GROK_API_KEY` or the supported `XAI_API_KEY` alias. The Gemini adapter tries the Interactions endpoint first and falls back to `generateContent` if needed.

For scheme questions, the model first identifies the intent and a search phrase. The backend searches its SQLite catalogue and, when records match, asks the model to answer using those records and returns their source links. Scheme retrieval does not call myScheme or another live web search service. If no LLM key is configured, catalogue-only scheme navigation has a limited demo fallback; other assistant requests return an unavailable response.

## Database-backed features

- **Schemes:** startup seeds two starter pension records with myScheme source URLs. `GET /schemes` filters stored rows by text and/or region and returns English/Hindi fields. The records are local seed data and are not automatically refreshed.
- **Complaints:** `POST /complaints` saves a record with a generated `SGT-CMP-...` reference and demo status. It is not transmitted to a government department. Complaint descriptions are stored in the configured database; the current complaint route does not pass them through the assistant redaction service.

The default database URL is `sqlite:///./sangath.db`, resolved from the backend process working directory. Use `DATABASE_URL` to select another SQLAlchemy-supported database. The MVP has no user authentication or production retention/access-control layer.

## Configuration

Copy `.env.example` to `.env`. The main settings are:

- `DATABASE_URL`, `CORS_ORIGINS`, `API_V1_PREFIX`, `ENVIRONMENT` — app and database settings
- `LLM_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL` — Gemini selection
- `GROK_API_KEY` (or `XAI_API_KEY`), `GROK_MODEL`, `GROQ_API_KEY`, `GROQ_MODEL` — optional fallbacks
- `BHASHINI_USER_ID`, `BHASHINI_UDYAT_KEY`, `BHASHINI_PIPELINE_ID` — optional ULCA service discovery credentials
- `BHASHINI_INFERENCE_KEY`, ASR service IDs, and TTS service IDs — direct inference configuration or service-ID overrides

Do not commit `.env` or put provider keys in `mobile/.env.local`. If using an Expo web client, add its exact origin to `CORS_ORIGINS`; native Android requests do not use browser CORS enforcement.

## Current boundaries and next steps

This is an MVP backend. It has no account/authentication layer, no database migrations, no live official scheme search, no government complaint submission, no persistent chat history, and no production-grade privacy guarantees. The next engineering steps are to add live-source retrieval with source freshness checks, make voice preview/approval consistent with text and document requests, design secure account and retention controls, then add reminders/caregiver workflows with explicit consent and move to a production database/deployment setup.
