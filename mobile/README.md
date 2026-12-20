# Sangath Mobile

Expo and React Native client for Sangath, a Hindi/English digital assistance app for older adults. The mobile app owns the screens, local interaction state, microphone and file-picker UI, and calls the Sangath FastAPI service. Provider credentials stay in the backend.

## Run locally (Windows PowerShell)

1. Start the backend first. Follow [the backend setup](../backend/README.md). It must listen on `0.0.0.0:8000` so a phone can reach it.

2. Install packages and configure the backend URL:

   ```powershell
   cd E:\Sangath\mobile
   npm install
   Copy-Item .env.example .env.local
   notepad .env.local
   ```

   Set `EXPO_PUBLIC_API_URL` to the computer's LAN IPv4 address, including `/api/v1`, for example `http://192.168.1.20:8000/api/v1`. Find the address with `ipconfig`. The phone and computer must be on the same Wi-Fi network, and Windows Firewall must allow the backend on port 8000.

3. Start Expo and open the project in Expo Go:

   ```powershell
   npx expo start -c
   ```

   Scan the QR code with Expo Go. If the app cannot reach the API, open `http://<computer-LAN-IP>:8000/api/v1/health` in the phone browser and check the backend, Wi-Fi, firewall, and URL.

## App structure

The project uses Expo Router and file-based routes under `src/app/`.

- `src/app/(home)/index.tsx` — home
- `src/app/(home)/assistant.tsx` — chat, voice, and document assistant
- `src/app/(home)/schemes.tsx` and `schemes/[schemeId].tsx` — scheme catalogue and detail
- `src/app/(home)/emergency.tsx`, `wellbeing.tsx` — support screens
- `src/app/(home)/complaints/` — register, track, and view a complaint
- `src/app/explore.tsx` — explore screen
- `src/services/` — API and speech helpers
- `src/contexts/language-context.tsx` — current English/Hindi selection
- `src/features/` — feature data and presentation components

The package is configured for Expo SDK 58, React Native 0.88, TypeScript, and Expo Router. Audio recording/playback, speech, file selection, and file upload use Expo modules already listed in `package.json`.

## How the mobile app talks to the backend

`src/services/api-config.ts` reads `EXPO_PUBLIC_API_URL`. Assistant and scheme requests use this base URL; the backend adds no mobile-side provider credentials. On native platforms assistant JSON requests use Expo's fetch implementation and multipart audio/document uploads use Expo File System. The web path uses browser `fetch` and `FormData`.

### Typed assistant message

1. The screen sends the text, selected language, and up to the last eight on-screen turns to `POST /assistant/prepare`.
2. The backend returns a redacted preview and a short-lived approval ID. The screen shows the prepared text for review.
3. When the user approves, the app sends the approval ID to `POST /assistant/respond`. The reply and any scheme sources are added to the chat.
4. If the returned intent is `scheme_search`, the app opens the schemes screen.

The assistant conversation is currently held in screen state; it is not a persistent account history.

### Voice

The app asks for microphone permission and displays a consent prompt before recording. On Android, Expo Audio records a WAV file; the browser path uses Expo Audio's recorder. The current flow is a recorded turn: the user taps Speak, then taps **Stop & Send** when finished. It is not continuous streaming transcription.

The app uploads the recording to `POST /assistant/voice/prepare`. The backend sends it to BHASHINI for speech-to-text, redacts the transcript, then returns a prepared request. The current mobile flow submits that approval ID automatically after transcription; it does not show the exact redacted transcript as a separate approval screen. The reply is spoken automatically. On native devices the app tries backend BHASHINI speech first and falls back to device speech; on web it uses device speech.

### Document or photo

The picker accepts PDF, JPEG, PNG, and WebP. The file and optional question are uploaded to `POST /assistant/document/prepare`. The backend extracts text locally using PDF text extraction and/or Tesseract OCR, then applies the same privacy preparation flow. The screen lets the user review and approve the returned text preview. The binary document is processed by the Sangath backend; the LLM request uses text, not the original binary file.

## Schemes and other screens

The schemes screen calls `GET /schemes` with optional `q` and `region` parameters, and detail screens call `GET /schemes/{scheme_id}`. The current backend catalogue is a small curated set of records with official source links; it is not a live government web search.

Complaint screens use the backend complaint endpoints when configured. A complaint record is a Sangath demo record, not a submission to a government department. The app also contains wellbeing and emergency screens; refer to their UI and service code for their current behavior.

## Privacy and configuration

- Keep Gemini, Grok, Groq, and BHASHINI credentials in `backend/.env` only. Do not put them in `EXPO_PUBLIC_*` variables; Expo embeds public variables in the client bundle.
- A selected document is uploaded to the Sangath backend for OCR. The backend's current flow sends only extracted, redacted text to the LLM after approval; the uploaded file itself is not sent to the LLM.
- Redaction is best-effort pattern matching, not a guarantee that all identifying or sensitive text is found. The backend README explains the patterns and the in-memory placeholder mapping.
- For voice, recording is sent to BHASHINI for transcription before assistant processing. The exact redacted voice transcript is not separately approved in the current screen flow.

## Current scope and next work

The mobile MVP includes home and feature screens, English/Hindi UI selection, typed assistant chat, record-and-submit voice, document upload, scheme navigation from assistant intent, and backend-backed scheme/complaint screens. Continuous live voice streaming, live official scheme search, medical reminders, and caregiver features are future work, not current mobile functionality.

For server endpoints, environment variables, OCR requirements, data flow, and privacy details, see [backend/README.md](../backend/README.md).
