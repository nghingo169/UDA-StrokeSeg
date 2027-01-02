from hashlib import sha256
from time import time
from uuid import uuid4

from sqlalchemy import text

from fastapi import HTTPException, status

from app.core.security import issue_token, verified_claims, verify_password
from app.db.session import SessionLocal, single_statement_session
from app.db import domain


def login(username: str, password: str, role: str | None = None) -> dict:
    user = domain.find_user(username, role, password) if password else None
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    sid = str(uuid4())
    expiry = int(time()) + 3600
    token = issue_token(user["role"], user["username"], session_id=sid, expires_at=expiry)
    # The session and audit entry succeed or roll back as one statement.
    with single_statement_session() as db:
        db.execute(text("""
            WITH issued AS (
                INSERT INTO user_session(session_id, user_id, token_hash, expires_at)
                VALUES (:sid, :uid, :digest, to_timestamp(:expiry))
                RETURNING user_id
            )
            INSERT INTO audit_log(user_id, action, entity_type, payload_snapshot)
            SELECT user_id, 'LOGIN', :role, '{"result":"OK"}'::jsonb FROM issued
        """), {"sid": sid, "uid": user["id"], "digest": sha256(token.encode()).hexdigest(),
               "expiry": expiry, "role": user["role"]})
    return {"access_token": token, "token_type": "bearer", "role": user["role"],
            "user": {**user, "identity_source": "postgresql-directory", "account_provisioned_locally": False}}


def verify_step_up(username: str, password: str) -> None:
    if not verify_password(password, domain.password_hash_for(username)):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")


def _audit(db, action: str, user: dict) -> None:
    db.execute(text('''
        INSERT INTO audit_log(user_id, action, entity_type, payload_snapshot)
        VALUES (:uid, :action, :role, '{"result":"OK"}'::jsonb)
    '''), {"uid": user["id"], "action": action, "role": user["role"]})


def authenticated_user(token: str, *, include_page=False) -> dict:
    claims = verified_claims(token)
    user = domain.session_user(claims["sub"], claims["role"], sha256(token.encode()).hexdigest(),
                               claims.get("sid", ""), "sid" not in claims, include_page=include_page)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")
    return user


def authenticate_token(token: str) -> tuple[str, str]:
    claims = verified_claims(token)
    with SessionLocal() as db:
        active = db.scalar(text('''
            SELECT s.status = 'ACTIVE' AND s.expires_at > now()
                   AND u.username = :username AND s.session_id::text = :sid
            FROM user_session s JOIN app_user u USING(user_id)
            WHERE s.token_hash = :digest
        '''), {"digest": sha256(token.encode()).hexdigest(), "username": claims["sub"], "sid": claims.get("sid", "")})
    # Tokens issued before session tracking have no sid or row until logout.
    if active is True or (active is None and "sid" not in claims):
        return claims["role"], claims["sub"]
    raise HTTPException(status_code=401, detail="Invalid token")


def logout(token: str, user: dict) -> None:
    claims = verified_claims(token)
    with SessionLocal.begin() as db:
        result = db.execute(text('''
            INSERT INTO user_session(user_id, token_hash, expires_at, status, last_state)
            VALUES (:uid, :digest, to_timestamp(:expiry), 'REVOKED', '{"status":"ACTIVE"}'::jsonb)
            ON CONFLICT (token_hash) DO UPDATE
            SET status = 'REVOKED', last_state = jsonb_build_object('status', user_session.status)
            WHERE user_session.status = 'ACTIVE' AND user_session.user_id = :uid
        '''), {"uid": user["id"], "digest": sha256(token.encode()).hexdigest(), "expiry": claims["exp"]})
        if result.rowcount:
            _audit(db, "LOGOUT", user)
