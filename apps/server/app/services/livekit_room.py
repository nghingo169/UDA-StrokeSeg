import asyncio
import logging
from datetime import timedelta
from urllib.parse import urlsplit

from livekit import api

from app.api.deps import CurrentUser
from app.core.config import settings
from app.schemas.consultation_schema import LiveKitJoinPayload


def _configured() -> bool:
    try:
        url = urlsplit(settings.livekit_url)
        secure = url.scheme == "wss" or (
            url.scheme == "ws" and url.hostname in {"localhost", "127.0.0.1", "::1"}
        )
        return bool(secure and url.hostname and not url.username and not url.query
                    and settings.livekit_api_key and settings.livekit_api_secret)
    except ValueError:
        return False


def issue_token(consultation_id: str, user: CurrentUser, chair: bool) -> dict | None:
    if not _configured():
        return None
    room = f"consultation-{consultation_id}"
    role = "chair" if chair else "member"
    grants = api.VideoGrants(
        room=room, room_join=True, room_admin=chair,
        can_publish=True, can_subscribe=True, can_publish_data=False,
    )
    token = (
        api.AccessToken(settings.livekit_api_key, settings.livekit_api_secret)
        .with_identity(user.username)
        .with_name(user.display_name)
        .with_attributes({"role": role})
        .with_grants(grants)
        .with_ttl(timedelta(minutes=2))
        .to_jwt()
    )
    return LiveKitJoinPayload(url=settings.livekit_url, token=token, room=room, role=role).model_dump()


async def close_room(consultation_id: str) -> None:
    if not _configured():
        return
    try:
        async with asyncio.timeout(3):
            async with api.LiveKitAPI(
                settings.livekit_url, settings.livekit_api_key, settings.livekit_api_secret
            ) as client:
                await client.room.delete_room(api.DeleteRoomRequest(room=f"consultation-{consultation_id}"))
    except Exception as exc:
        logging.getLogger(__name__).warning("LiveKit cleanup failed (%s)", type(exc).__name__)
