
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


# Localiza a pasta principal do projeto VYKO
BASE_DIR = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    app_name: str = "VYKO"
    app_env: str = "development"
    app_debug: bool = True

    database_url: str
    secret_key: str
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
