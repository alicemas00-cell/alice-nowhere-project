import os
import re
import unicodedata
import uuid
from datetime import datetime, timezone, timedelta

import bcrypt
import jwt
from fastapi import HTTPException, Request
from pymongo import MongoClient

JWT_ALGORITHM = "HS256"

_mongo_client = None


def _get_collection():
    global _mongo_client
    if _mongo_client is None:
        _mongo_client = MongoClient(os.environ["MONGO_URL"])
    db = _mongo_client[os.environ["DB_NAME"]]
    return db["media_blobs"]


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(minutes=15), "type": "access"}
    return jwt.encode(payload, os.environ["JWT_SECRET"], algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, os.environ["JWT_SECRET"], algorithm=JWT_ALGORITHM)


def decode_token(token: str, kind: str) -> dict:
    try:
        payload = jwt.decode(token, os.environ["JWT_SECRET"], algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Sessione scaduta")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token non valido")
    if payload.get("type") != kind:
        raise HTTPException(status_code=401, detail="Token non valido")
    return payload


def token_from_request(request: Request):
    token = request.cookies.get("access_token")
    if not token:
        header = request.headers.get("Authorization", "")
        if header.startswith("Bearer "):
            token = header[7:]
    return token


def set_auth_cookies(response, access: str, refresh: str = None) -> None:
    response.set_cookie(key="access_token", value=access, httponly=True, secure=True, samesite="none", max_age=900, path="/")
    if refresh:
        response.set_cookie(key="refresh_token", value=refresh, httponly=True, secure=True, samesite="none", max_age=604800, path="/")


def slugify(text: str) -> str:
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    s = re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-")
    return s or uuid.uuid4().hex[:8]


def init_storage(force: bool = False) -> bool:
    _get_collection()
    return True


def put_object(path: str, data: bytes, content_type: str) -> dict:
    col = _get_collection()
    col.update_one(
        {"path": path},
        {"$set": {"path": path, "data": data, "content_type": content_type, "size": len(data)}},
        upsert=True,
    )
    return {"path": path, "size": len(data)}


def get_object(path: str) -> tuple:
    col = _get_collection()
    doc = col.find_one({"path": path})
    if not doc or "data" not in doc:
        raise HTTPException(status_code=404, detail="File non trovato")
    raw = doc["data"]
    data = bytes(raw) if not isinstance(raw, (bytes, bytearray)) else bytes(raw)
    return data, doc.get("content_type", "application/octet-stream")
