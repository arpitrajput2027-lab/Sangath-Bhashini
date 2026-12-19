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
- `/docs` provides the generated OpenAPI interface.
- `/openapi.json` serves the OpenAPI schema.

The scheme API currently searches two reviewed starter records sourced from myScheme listings. It does not scrape that portal or refresh records automatically. The complaint table is only a schema foundation; no complaint API is connected yet. The mobile app uses `EXPO_PUBLIC_API_URL` when configured and falls back to its local catalogue if the backend cannot be reached.

Development table creation uses SQLAlchemy `create_all`; add database migrations before production use. Never commit `.env` files or place service credentials in the mobile app. Error responses omit submitted values, and logs should not include complaint contents or other personal data.
