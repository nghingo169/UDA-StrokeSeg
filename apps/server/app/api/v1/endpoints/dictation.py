from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.api.deps import CurrentUser, get_current_user

router = APIRouter(prefix="/dictation", tags=["dictation"])


class DictationRequest(BaseModel):
    language: str = "en-US"
    study_id: str | None = None


@router.post("/transcribe")
def transcribe(body: DictationRequest, user: CurrentUser = Depends(get_current_user)):
    raise HTTPException(status_code=501, detail="Server-side dictation is not configured")
