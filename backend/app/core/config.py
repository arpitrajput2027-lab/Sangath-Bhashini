from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Sangath API"
    app_version: str = "0.1.0"
    environment: str = "development"
    database_url: str = "sqlite:///./sangath.db"
    cors_origins: list[str] = ["http://localhost:8081", "http://localhost:19006"]
    api_v1_prefix: str = "/api/v1"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache

def get_settings() -> Settings:
    return Settings()
