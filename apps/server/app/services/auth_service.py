from datetime import datetime, timezone

from fastapi import HTTPException, status

from app.core.security import issue_token, verify_demo_password
from app.db import state as store
from app.db import domain


def hrm_status() -> dict:
    state = store.snapshot()
    return {
        "provider": "PostgreSQL directory",
        "protocol": "Local directory",
        "status": "connected",
        "directory_users": len(domain.list_users()),
        "local_account_provisioning": False,
        "last_sync": state.get("hrm_last_sync"),
    }


def sync_hrm() -> dict:
    store.mutate(lambda state: state.__setitem__("hrm_last_sync", datetime.now(timezone.utc).isoformat()))
    return {"message": "HRM directory synchronized", **hrm_status()}


def login(username: str, password: str, role: str | None = None) -> dict:
    verify_demo_password(password)

    user = domain.find_user(username, role)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unknown user")
    token = issue_token(user["role"], user["username"])
    domain.write_audit("LOGIN", user["username"], user["role"])
    return {"access_token": token, "token_type": "bearer", "role": user["role"],
            "user": {**user, "identity_source": "postgresql-directory", "account_provisioned_locally": False}}
