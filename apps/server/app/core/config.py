from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="UDA_", env_file=(".env", "apps/server/.env"), extra="ignore")

    app_name: str = "UDA-StrokeSeg API"
    api_prefix: str = "/api/v1"
    database_url: str = "postgresql+psycopg://uda:uda_dev_password@localhost:5432/uda_strokeseg"
    isles_base_url: str = Field(
        default="",
        validation_alias=AliasChoices("UDA_ISLES_BASE_URL", "ISLES_BASE_URL", "VITE_ISLES_BASE_URL"),
    )
    isles_data_root: Path | None = None
    kafka_bootstrap_servers: str = "localhost:9092"
    inference_artifact_dir: Path | None = None
    demo_mode: bool = False
    demo_password: str = ""
    cors_origins: list[str] = [
        "http://localhost:8443",
        "http://127.0.0.1:8443",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    zoom_account_id: str = ""
    zoom_client_id: str = ""
    zoom_client_secret: str = ""
    zoom_sdk_key: str = ""
    zoom_sdk_secret: str = ""
    zoom_refresh_token: str = ""
    zoom_redirect_uri: str = "https://uda-strokeseg.vercel.app/api/v1/zoom/callback"
    zoom_host_user_id: str = "me"
    zoom_sdk_version: str = "6.10.0"
    zoom_webhook_secret: str = ""


settings = Settings()
