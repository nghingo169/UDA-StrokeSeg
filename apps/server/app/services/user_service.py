from app.db import domain


def list_users() -> list[dict]:
    return domain.list_users()


def get_user(user_id: str) -> dict | None:
    return domain.get_directory_user(user_id)
