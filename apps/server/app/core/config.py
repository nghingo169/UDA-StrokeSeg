import os
from pathlib import Path
from urllib.parse import urlsplit

from pydantic import AliasChoices, Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="UDA_", env_file=(".env", "apps/server/.env"),
                                      extra="ignore", hide_input_in_errors=True)

    app_name: str = "UDA-StrokeSeg API"
    api_prefix: str = "/api/v1"
    cloud_api: bool = False
    database_url: str = "postgresql+psycopg://uda:uda_dev_password@localhost:5432/uda_strokeseg"
    isles_base_url: str = Field(
        default="",
        validation_alias=AliasChoices("UDA_ISLES_BASE_URL", "ISLES_BASE_URL", "VITE_ISLES_BASE_URL"),
    )
    kafka_bootstrap_servers: str = "localhost:9092"
    # Local imaging is an explicit offline override, never inferred from the checkout.
    isles_local_dir: Path | None = None
    inference_artifact_dir: Path | None = None
    hrm_export: Path | None = None
    checkpoint_dir: Path = Path.home() / '.uda-strokeseg' / 'checkpoints'
    inference_python: Path | None = None
    backup_dir: Path = Path.home() / '.uda-strokeseg' / 'backups'
    recovery_database_url: str = ''
    pg_bin: Path | None = None
    critical_limit_minutes: int = Field(default=60, gt=1)
    auth_secret: str = ""
    cors_origins: list[str] = [
        "http://localhost:8443",
        "http://127.0.0.1:8443",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    livekit_url: str = ""
    livekit_api_key: str = ""
    livekit_api_secret: str = Field(default="", repr=False)
    local_livekit_url: str | None = None
    local_livekit_api_key: str | None = None
    local_livekit_api_secret: str | None = Field(default=None, repr=False)
    ai_notetaker_enabled: bool = False

    @model_validator(mode="after")
    def select_livekit(self) -> "Settings":
        if self.cloud_api:
            if len(self.auth_secret.strip()) < 32:
                raise ValueError("UDA_AUTH_SECRET must contain at least 32 characters")
            database = urlsplit(self.database_url)
            if (database.scheme != "postgresql+psycopg"
                    or database.hostname in {None, "localhost", "127.0.0.1", "::1"}):
                raise ValueError("Set UDA_DATABASE_URL to the existing PostgreSQL database using postgresql+psycopg")
            url = urlsplit(self.livekit_url)
            if not (url.scheme == "wss" and (url.hostname or "").endswith(".livekit.cloud")
                    and url.username is None and not url.query and not url.fragment
                    and self.livekit_api_key.strip() and self.livekit_api_secret.strip()):
                raise ValueError("Configure UDA_LIVEKIT_URL, UDA_LIVEKIT_API_KEY and UDA_LIVEKIT_API_SECRET for LiveKit Cloud")
            return self
        if os.getenv("VERCEL") == "1" or os.getenv("VERCEL_ENV") in {"production", "preview"}:
            return self
        # Select one complete group. Never sign local tokens with a Cloud secret.
        if any(value is not None for value in (
            self.local_livekit_url, self.local_livekit_api_key, self.local_livekit_api_secret
        )):
            self.livekit_url = self.local_livekit_url or ""
            self.livekit_api_key = self.local_livekit_api_key or ""
            self.livekit_api_secret = self.local_livekit_api_secret or ""
        return self


settings = Settings()
