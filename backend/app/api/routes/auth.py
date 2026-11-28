"""User registration, login (JWT), and current-user profile endpoints."""

import re
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.auth import (
    create_access_token,
    get_current_user_required,
    hash_password,
    verify_password,
)


router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Authentication & RBAC"],
)

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class RegisterRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)
    role: Literal["admin", "reviewer", "developer"] = "developer"

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        lowered = value.lower()
        if not EMAIL_PATTERN.match(lowered):
            raise ValueError("Enter a valid email address.")
        return lowered


class LoginRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.lower()


def _get_users_collection(request: Request):
    database = getattr(request.app.state, "db", None)
    if database is None:
        raise HTTPException(status_code=503, detail="Database is unavailable.")
    return database["users"]


def _public_user(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "email": doc["email"],
        "role": doc["role"],
        "created_at": doc.get("created_at"),
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register_user(payload: RegisterRequest, request: Request):
    users = _get_users_collection(request)

    existing = await users.find_one({"email": payload.email})
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    now = datetime.now(timezone.utc)
    doc = {
        "name": payload.name,
        "email": payload.email,
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "created_at": now,
    }
    inserted = await users.insert_one(doc)
    doc["_id"] = inserted.inserted_id

    token = create_access_token({
        "sub": str(doc["_id"]),
        "email": doc["email"],
        "name": doc["name"],
        "role": doc["role"],
    })
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _public_user(doc),
    }


@router.post("/login")
async def login_user(payload: LoginRequest, request: Request):
    users = _get_users_collection(request)

    doc = await users.find_one({"email": payload.email})
    if doc is None or not verify_password(payload.password, doc.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token({
        "sub": str(doc["_id"]),
        "email": doc["email"],
        "name": doc["name"],
        "role": doc["role"],
    })
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _public_user(doc),
    }


@router.get("/me")
async def get_me(user: dict = Depends(get_current_user_required)):
    return {
        "id": user["sub"],
        "name": user.get("name"),
        "email": user.get("email"),
        "role": user.get("role"),
    }
