from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Response, status
from pymongo.errors import DuplicateKeyError
from app.core.config import settings
from app.core.security import create_access_token, hash_password, verify_password
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.schemas.auth import LoginRequest, RegisterRequest, UserOut

router = APIRouter(prefix="/api/auth", tags=["Auth"])


def _set_auth_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="lax",
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, response: Response):
    db = get_db()
    email = payload.email.lower().strip()
    now = datetime.now(timezone.utc)
    doc = {
        "full_name": payload.full_name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "created_at": now,
    }

    try:
        result = await db.users.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user_id = str(result.inserted_id)
    token = create_access_token(user_id=user_id, email=email)
    _set_auth_cookie(response, token)

    return UserOut(
        id=user_id,
        full_name=doc["full_name"],
        email=email,
        created_at=now,
    )


@router.post("/login", response_model=UserOut)
async def login(payload: LoginRequest, response: Response):
    db = get_db()
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})

    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    user_id = str(user["_id"])
    token = create_access_token(user_id=user_id, email=user["email"])
    _set_auth_cookie(response, token)

    return UserOut(
        id=user_id,
        full_name=user["full_name"],
        email=user["email"],
        created_at=user["created_at"],
    )


@router.post("/logout", status_code=status.HTTP_200_OK)
async def logout(response: Response):
    response.delete_cookie(key="access_token", path="/")
    return {"message": "Logged out"}


@router.get("/me", response_model=UserOut)
async def me(current_user: dict = Depends(get_current_user)):
    return UserOut(**current_user)
