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

    # Optional OpenAI-compatible fallback LLMs (kept server-side only)
    grok_api_key: str | None = None
    xai_api_key: str | None = None
    grok_model: str = "grok-3-mini"
    grok_base_url: str = "https://api.x.ai/v1/chat/completions"
    groq_api_key: str | None = None
    groq_model: str = "llama-3.3-70b-versatile"
    groq_base_url: str = "https://api.groq.com/openai/v1/chat/completions"

    # BHASHINI Dhruva + ULCA pipeline discovery (kept server-side only)
    bhashini_user_id: str | None = None
    bhashini_udyat_key: str | None = None
    bhashini_pipeline_id: str | None = None
    bhashini_ulca_pipeline_url: str = "https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline"
    bhashini_inference_key: str | None = None
    bhashini_asr_service_id: str | None = None
    bhashini_asr_hi_service_id: str | None = None
    bhashini_asr_en_service_id: str | None = None
    bhashini_tts_service_id: str | None = None
    bhashini_tts_hi_service_id: str | None = None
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
