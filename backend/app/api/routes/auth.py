"""User registration, login (JWT), and current-user profile endpoints."""

import re
from datetime import datetime, timezone
from typing import Literal

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.auth import (
    create_access_token,
    extract_bearer_user,
    get_current_user_required,
    hash_password,
    require_admin,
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
    """Create an account.

    Role assignment is deliberately restricted: the very first account becomes
    ``admin``; afterwards new accounts are always ``developer`` unless an
    authenticated admin explicitly requests another role.
    """
    users = _get_users_collection(request)

    existing = await users.find_one({"email": payload.email})
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    any_user = await users.find_one({})
    caller = extract_bearer_user(request)

    if any_user is None:
        assigned_role = "admin"
    elif caller is not None and caller.get("role") == "admin":
        assigned_role = payload.role
    else:
        assigned_role = "developer"

    now = datetime.now(timezone.utc)
    doc = {
        "name": payload.name,
        "email": payload.email,
        "password_hash": hash_password(payload.password),
        "role": assigned_role,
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


class RoleUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Literal["admin", "reviewer", "developer"]


@router.get("/users")
async def list_users(request: Request, _admin: dict = Depends(require_admin)):
    """Admin only: list all accounts (never includes password hashes)."""
    users = _get_users_collection(request)
    docs = await users.find({}).sort("created_at", 1).to_list(length=1000)
    return [_public_user(doc) for doc in docs]


@router.patch("/users/{user_id}/role")
async def update_user_role(
    user_id: str,
    payload: RoleUpdateRequest,
    request: Request,
    _admin: dict = Depends(require_admin),
):
    """Admin only: change a user's role. The last admin cannot be demoted."""
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=400, detail="Invalid user ID.")

    users = _get_users_collection(request)
    target = await users.find_one({"_id": ObjectId(user_id)})
    if target is None:
        raise HTTPException(status_code=404, detail="User not found.")

    if target["role"] == "admin" and payload.role != "admin":
        admin_count = await users.count_documents({"role": "admin"})
        if admin_count <= 1:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Cannot demote the last remaining admin.",
            )

    await users.update_one({"_id": target["_id"]}, {"$set": {"role": payload.role}})
    target["role"] = payload.role
    return _public_user(target)
