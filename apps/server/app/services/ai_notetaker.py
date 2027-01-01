from app.core.config import settings


def notetaker_status() -> str:
    """Reserved for local faster-whisper and rule-based notes. No recording or dispatch."""
    return "not_implemented" if settings.ai_notetaker_enabled else "disabled"
