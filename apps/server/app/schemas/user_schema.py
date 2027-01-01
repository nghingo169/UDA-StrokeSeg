from uuid import UUID

from pydantic import BaseModel


class DirectoryUserOut(BaseModel):
    id: UUID
    username: str
    display_name: str
    employee_id: str
    role: str | None
    initials: str
    email: str | None
    department: str | None
    is_active: bool
