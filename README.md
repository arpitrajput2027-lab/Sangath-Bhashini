# Sangath (Bhashini Hackathon)

Sangath is a Hindi/English mobile assistant for older adults. The current MVP combines an Expo app with a FastAPI backend for assistant requests, a small seeded scheme catalogue, and demo complaint records.

## Demo Screenshots

<table>
  <tr>
    <td><img src="Demo%20Images/img_01.jpeg" alt="Sangath demo screenshot 1" width="220"></td>
    <td><img src="Demo%20Images/img_02.jpeg" alt="Sangath demo screenshot 2" width="220"></td>
    <td><img src="Demo%20Images/img_03.jpeg" alt="Sangath demo screenshot 3" width="220"></td>
  </tr>
  <tr>
    <td><img src="Demo%20Images/img_04.jpeg" alt="Sangath demo screenshot 4" width="220"></td>
    <td><img src="Demo%20Images/img_05.jpeg" alt="Sangath demo screenshot 5" width="220"></td>
    <td><img src="Demo%20Images/img_06.jpeg" alt="Sangath demo screenshot 6" width="220"></td>
  </tr>
</table>

## Run locally (Windows PowerShell)

**Backend terminal**

```powershell
cd E:\Sangath\backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Add provider credentials to backend/.env, then:
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Mobile terminal**

```powershell
cd E:\Sangath\mobile
npm install
Copy-Item .env.example .env.local
# Set EXPO_PUBLIC_API_URL=http://<computer-LAN-IP>:8000/api/v1
npx expo start -c
```

For Expo Go, keep the phone and computer on the same Wi-Fi network. Check backend reachability at `http://<computer-LAN-IP>:8000/api/v1/health`. Keep all API keys in `backend/.env`; never put them in the mobile app.

## Architecture

```mermaid
flowchart LR
  M[Expo mobile app] -->|REST /api/v1| API[FastAPI backend]
  API --> DB[(SQLite: schemes and demo complaints)]
  API -->|voice transcription and speech| BH[BHASHINI]
  API --> P[Local privacy checks and approval state]
  P -->|approved redacted text| L[Gemini; optional Grok/Groq fallback]
  L --> P
  P -->|reply, intent, sources| M
  API -->|PDF/image text extraction and OCR| OCR[Backend-local OCR]
```

The mobile app sends requests to FastAPI. The backend routes scheme and complaint operations to SQLite and runs assistant privacy checks before external LLM calls. BHASHINI handles speech-to-text and text-to-speech. Documents are uploaded to the backend for text extraction/OCR; the assistant provider receives text, not the original binary document.

## MVP scope and privacy

The app currently has typed chat, record-and-submit voice, document upload, Hindi/English UI, scheme navigation, and scheme/complaint screens. The privacy layer masks common identifiers with request-scoped placeholders and keeps their reverse map in backend process memory for the short-lived approval. This is best-effort pattern matching, not a guarantee of anonymity. Text and document requests show a prepared preview; the current voice screen submits the prepared transcript after transcription without a separate redacted-transcript approval screen.

The scheme catalogue is seeded local data with official source links; it is not a live government web search. Complaint records remain Sangath demo records and are not submitted to a government department. Live official scheme search, continuous voice streaming, medical reminders, caregiver features, and production authentication/deployment are future work.

## Project folders

- `mobile/` — Expo Router, React Native, TypeScript client
- `backend/` — FastAPI routes, assistant services, OCR, SQLAlchemy models
- `docs/` — project notes and architecture documents

See [mobile/README.md](mobile/README.md) and [backend/README.md](backend/README.md) for component setup and request flows.
