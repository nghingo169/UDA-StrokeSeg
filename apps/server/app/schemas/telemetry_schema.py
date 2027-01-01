from pydantic import BaseModel, Field


class SuspendRequest(BaseModel):
    reason: str
    resume: bool = False


class ReassignRequest(BaseModel):
    study_id: str
    assignee: str
    reason: str | None = Field(default=None, max_length=500)
