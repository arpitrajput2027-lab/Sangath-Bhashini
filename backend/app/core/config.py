from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Sangath API"
    app_version: str = "0.1.0"
    environment: str = "development"
    database_url: str = "sqlite:///./sangath.db"
    cors_origins: list[str] = ["http://localhost:8081", "http://localhost:19006"]
    api_v1_prefix: str = "/api/v1"
    llm_provider: str = "gemini"
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-3.5-flash-lite"
    bhashini_inference_key: str | None = None
    bhashini_asr_service_id: str | None = None
    bhashini_tts_service_id: str | None = None
    bhashini_tts_en_service_id: str | None = None
    bhashini_pipeline_url: str = "https://dhruva-api.bhashini.gov.in/services/inference/pipeline"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache

def get_settings() -> Settings:
    return Settings()
