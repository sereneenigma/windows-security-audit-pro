"""Local user authentication routes using PBKDF2-SHA256 password hashing and SQLite sessions."""
import hashlib
import hmac
import os
import re
import secrets
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from ..utils import db

router = APIRouter()

_USERNAME_RE = re.compile(r"^[a-zA-Z0-9_.-]{3,32}$")


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120_000)
    return f"{salt.hex()}:{digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, digest_hex = stored_hash.split(":", 1)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(digest_hex)
    except ValueError:
        return False
    actual = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120_000)
    return hmac.compare_digest(actual, expected)


def ensure_default_admin():
    """Seed an initial administrator account if no users exist yet."""
    if db.count_users() == 0:
        db.create_user(
            username="admin",
            full_name="Anushka Pachori",
            role="Security Administrator",
            password_hash=hash_password("admin123"),
        )


def _public_user(user: dict) -> dict:
    return {
        "id": user["id"],
        "username": user["username"],
        "full_name": user["full_name"],
        "role": user["role"],
        "created_at": user.get("created_at"),
    }


def _extract_token(authorization: str | None) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Not authenticated")
    return authorization.split(" ", 1)[1].strip()


class LoginRequest(BaseModel):
    username: str
    password: str


class RegisterRequest(BaseModel):
    username: str
    password: str
    full_name: str = ""


@router.post("/auth/login")
def login(req: LoginRequest):
    ensure_default_admin()
    username = req.username.strip().lower()
    user = db.get_user_by_username(username)
    if not user or not verify_password(req.password, user["password_hash"]):
        raise HTTPException(401, "Invalid username or password")

    token = secrets.token_urlsafe(32)
    db.create_session(token, user["id"])
    return {"token": token, "user": _public_user(user)}


@router.post("/auth/register")
def register(req: RegisterRequest):
    ensure_default_admin()
    username = req.username.strip().lower()
    if not _USERNAME_RE.match(username):
        raise HTTPException(400, "Username must be 3-32 characters (letters, numbers, _, ., -)")
    if len(req.password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters")
    if db.get_user_by_username(username):
        raise HTTPException(409, "Username already exists")

    full_name = req.full_name.strip() or username
    user = db.create_user(
        username=username,
        full_name=full_name,
        role="Security Analyst",
        password_hash=hash_password(req.password),
    )
    token = secrets.token_urlsafe(32)
    db.create_session(token, user["id"])
    return {"token": token, "user": user}


@router.get("/auth/me")
def me(authorization: str | None = Header(default=None)):
    token = _extract_token(authorization)
    user = db.get_user_by_token(token)
    if not user:
        raise HTTPException(401, "Session expired or invalid")
    return {"user": _public_user(user)}


@router.post("/auth/logout")
def logout(authorization: str | None = Header(default=None)):
    token = _extract_token(authorization)
    db.delete_session(token)
    return {"ok": True}
