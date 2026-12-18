import asyncio
import logging
import os
import re
import uuid
import json
from pywebpush import WebPushException, webpush
from contextlib import suppress
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Annotated, Optional
from urllib.parse import urlparse

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

from bson import ObjectId
from fastapi import APIRouter, Depends, FastAPI, File, HTTPException, Request, Response, UploadFile
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, BeforeValidator, ConfigDict, EmailStr, Field
from pymongo import ASCENDING, DESCENDING, IndexModel
from starlette.middleware.cors import CORSMiddleware

from helpers import (create_access_token, create_refresh_token, decode_token, get_object, hash_password, init_storage,
                     put_object, set_auth_cookies, slugify, token_from_request, verify_password)

client = AsyncIOMotorClient(os.environ["MONGO_URL"])
db = client[os.environ["DB_NAME"]]
APP_NAME = os.environ["APP_NAME"]
logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")

INDEXES: dict[str, list[IndexModel]] = {
    "users": [IndexModel([("email", ASCENDING)], name="email", unique=True)],
    "login_attempts": [IndexModel([("identifier", ASCENDING)], name="identifier")],
    "articles": [
        IndexModel([("slug", ASCENDING)], name="slug", unique=True),
        IndexModel([("country", ASCENDING), ("created_at", DESCENDING)], name="country_created"),
    ],
    "files": [IndexModel([("storage_path", ASCENDING)], name="storage_path")],
    "pages": [IndexModel([("slug", ASCENDING)], name="slug", unique=True)],
    "countries": [IndexModel([("slug", ASCENDING)], name="slug", unique=True), IndexModel([("map_id", ASCENDING)], name="map_id", unique=True)],
    "settings": [IndexModel([("key", ASCENDING)], name="key", unique=True)],
    "clicks": [IndexModel([("created_at", DESCENDING)], name="created_at"), IndexModel([("url", ASCENDING)], name="url")],
    "pageviews": [IndexModel([("created_at", DESCENDING)], name="pv_created_at"), IndexModel([("path", ASCENDING)], name="pv_path")],
    "comments": [IndexModel([("article_slug", ASCENDING), ("created_at", ASCENDING)], name="article_comments")],
    "contacts": [
        IndexModel([("email", ASCENDING)], name="email", unique=True),
        IndexModel([("updated_at", DESCENDING)], name="contacts_updated")],
    "push_subscriptions": [IndexModel([("endpoint", ASCENDING)], name="endpoint", unique=True)],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


PyObjectId = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, ObjectId) else v)]


class BaseDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    id: Optional[PyObjectId] = Field(default=None, alias="_id")

    @classmethod
    def from_mongo(cls, doc: dict):
        return cls.model_validate(doc)

    def to_mongo(self) -> dict:
        data = self.model_dump(by_alias=True, exclude={"id"})
        return data


class Article(BaseDocument):
    title: str
    slug: str
    country: str = "albania"
    excerpt: str = ""
    cover_url: str = ""
    content_html: str = ""
    published: bool = False
    created_at: str
    updated_at: str


class ArticleIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    country: str = "albania"
    excerpt: str = ""
    cover_url: str = ""
    content_html: str = ""
    published: bool = False


def _id() -> str:
    return uuid.uuid4().hex[:10]


class PackItem(BaseModel):
    id: str = Field(default_factory=_id)
    name: str = Field(default="", max_length=120)
    note: str = Field(default="", max_length=600)
    photo_url: str = ""
    affiliate_url: str = Field(default="", max_length=1000)


class PackSection(BaseModel):
    id: str = Field(default_factory=_id)
    title: str = Field(default="", max_length=80)
    items: list[PackItem] = []


DEFAULT_SECTIONS = ["Vestiti", "Tecnologia", "Documenti", "Salute", "Varie"]


class PageIn(BaseModel):
    title: str = Field(default="", max_length=200)
    intro_html: str = ""
    sections: list[PackSection] = []


class Page(BaseDocument):
    slug: str
    title: str = ""
    intro_html: str = ""
    sections: list[PackSection] = []
    updated_at: str = ""


class Country(BaseDocument):
    slug: str
    map_id: str
    name: str
    letter: str
    cover_url: str = ""
    tagline: str = ""
    hidden: bool = False
    created_at: str = ""


class CountryIn(BaseModel):
    map_id: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=80)
    letter: str = Field(min_length=1, max_length=1)
    cover_url: str = ""
    tagline: str = Field(default="", max_length=200)
    hidden: bool = False


class GalleryPhoto(BaseModel):
    src: str
    alt: str = ""
    caption: str = ""


class SettingsIn(BaseModel):
    affiliate_notice: Optional[str] = Field(default=None, max_length=500)
    gallery_photos: Optional[list[GalleryPhoto]] = None
    full_gallery_photos: Optional[list[GalleryPhoto]] = None


DEFAULT_NOTICE = "Questa pagina contiene link affiliati: se acquisti, ricevo una piccola commissione senza costi per te."
RESERVED_SLUGS = {"mappa", "accesso", "scrivi", "cosa-porto-con-me", "api", "img", "data", "codice", "zaino"}


class ClickIn(BaseModel):
    url: str = Field(min_length=1, max_length=1000)
    label: str = Field(default="", max_length=200)
    page: str = Field(default="", max_length=300)
    source: str = Field(default="", max_length=30)


class PageViewIn(BaseModel):
    path: str = Field(min_length=1, max_length=300)
    visitor_id: str = Field(default="", max_length=100)
  

def _normalize_website(raw: str) -> str:
    val = (raw or "").strip()
    if not val:
        return ""
    if not val.startswith(("http://", "https://")):
        val = f"https://{val}"
    parsed = urlparse(val)
    if parsed.scheme not in ("http", "https") or not parsed.netloc or "." not in parsed.netloc:
        return ""
    return val


class CommentIn(BaseModel):
    author_name: str = Field(min_length=1, max_length=80)
    email: Optional[EmailStr] = None
    website: str = Field(default="", max_length=200)
    content: str = Field(min_length=1, max_length=2000)
    parent_id: Optional[str] = None
    notify_updates: bool = False
    accept_terms: bool = True
    honeypot: str = Field(default="", max_length=200)

class NewsletterIn(BaseModel):
    email: EmailStr
    honeypot: str = Field(default="", max_length=200)

class PushKeys(BaseModel):
    p256dh: str = Field(min_length=1)
    auth: str = Field(min_length=1)


class PushSubscriptionIn(BaseModel):
    endpoint: str = Field(min_length=1, max_length=2000)
    keys: PushKeys

class LoginIn(BaseModel):
    email: str
    password: str


class PasswordIn(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)


app = FastAPI()
raw_origins = os.environ.get(
    "CORS_ORIGINS",
    "https://www.alicenowhereproject.com,https://alicenowhereproject.com",
)
allowed_origins = [o.strip().rstrip("/") for o in raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)
api = APIRouter(prefix="/api")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

async def _upsert_contact(
    email: str,
    *,
    name: str = "",
    website: str = "",
    source: str = "newsletter",
    article_slug: str = "",
    newsletter_opt_in: Optional[bool] = None,
) -> None:
    clean_email = email.strip().lower()
    if not clean_email:
        return
    now = now_iso()
    existing = await db.contacts.find_one({"email": clean_email})

    if not existing:
        doc = {
            "email": clean_email,
            "name": name.strip(),
            "website": website.strip(),
            "newsletter_opt_in": bool(newsletter_opt_in) if newsletter_opt_in is not None else (source == "newsletter"),
            "sources": [source],
            "article_slug": article_slug,
            "created_at": now,
            "updated_at": now,
        }
        await db.contacts.insert_one(doc)
        return

    update: dict = {"updated_at": now}
    sources = list(dict.fromkeys([*(existing.get("sources") or []), source]))
    update["sources"] = sources
    if name.strip() and not existing.get("name"):
        update["name"] = name.strip()
    if website.strip() and not existing.get("website"):
        update["website"] = website.strip()
    if article_slug:
        update["article_slug"] = article_slug
    if newsletter_opt_in is True:
        update["newsletter_opt_in"] = True
    elif newsletter_opt_in is False and "newsletter_opt_in" not in existing:
        update["newsletter_opt_in"] = False

    await db.contacts.update_one({"_id": existing["_id"]}, {"$set": update})

def _send_push_sync(sub_doc: dict, payload: dict) -> Optional[str]:
    private_key = os.environ.get("VAPID_PRIVATE_KEY", "").strip()
    subject = os.environ.get("VAPID_SUBJECT", "").strip()
    if not private_key or not subject:
        logger.warning("VAPID_PRIVATE_KEY o VAPID_SUBJECT non impostate: notifica push saltata")
        return None
    try:
        webpush(
            subscription_info={
                "endpoint": sub_doc["endpoint"],
                "keys": sub_doc["keys"],
            },
            data=json.dumps(payload),
            vapid_private_key=private_key,
            vapid_claims={"sub": subject},
        )
        return None
    except WebPushException as exc:
        status = exc.response.status_code if exc.response is not None else None
        if status in (404, 410):
            return sub_doc["endpoint"]
        logger.error("Errore invio push (%s): %s", status, exc)
        return None
    except Exception as exc:
        logger.error("Errore imprevisto invio push: %s", exc)
        return None


async def _notify_new_comment(article_slug: str, author_name: str, content: str) -> None:
    subs = await db.push_subscriptions.find({}).to_list(100)
    if not subs:
        return
    preview = re.sub(r"\s+", " ", content).strip()
    if len(preview) > 120:
        preview = preview[:117] + "…"
    payload = {
        "title": f"Nuovo commento di {author_name}",
        "body": preview,
        "url": f"/{article_slug}",
    }
    stale_endpoints: list[str] = []
    for sub in subs:
        expired = await asyncio.to_thread(_send_push_sync, sub, payload)
        if expired:
            stale_endpoints.append(expired)
    if stale_endpoints:
        await db.push_subscriptions.delete_many({"endpoint": {"$in": stale_endpoints}})

async def current_admin(request: Request) -> dict:
    token = token_from_request(request)
    if not token:
        raise HTTPException(status_code=401, detail="Non autenticata")
    payload = decode_token(token, "access")
    user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=401, detail="Utente non trovato")
    return {"id": str(user["_id"]), "email": user["email"], "name": user.get("name", ""), "role": user["role"]}


async def optional_admin(request: Request) -> Optional[dict]:
    try:
        return await current_admin(request)
    except HTTPException:
        return None


@api.get("/")
async def root():
    return {"message": "Alice NowHere API"}


@api.post("/auth/login")
async def login(body: LoginIn, request: Request, response: Response):
    email = body.email.strip().lower()
    identifier = f"{request.client.host if request.client else 'x'}:{email}"
    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("count", 0) >= 5 and attempt.get("locked_until", "") > now_iso():
        raise HTTPException(status_code=429, detail="Troppi tentativi. Riprova tra 15 minuti.")
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        count = (attempt or {}).get("count", 0) + 1
        locked = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat() if count >= 5 else ""
        await db.login_attempts.update_one({"identifier": identifier}, {"$set": {"count": count, "locked_until": locked}}, upsert=True)
        raise HTTPException(status_code=401, detail="Email o password non corretti")
    await db.login_attempts.delete_many({"identifier": identifier})
    uid = str(user["_id"])
    access_token = create_access_token(uid, email)
    refresh_token = create_refresh_token(uid)
    set_auth_cookies(response, access_token, refresh_token)
    return {
        "id": uid,
        "email": email,
        "name": user.get("name", ""),
        "role": user["role"],
        "access_token": access_token,
        "refresh_token": refresh_token,
    }


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/", secure=True, samesite="none")
    response.delete_cookie("refresh_token", path="/", secure=True, samesite="none")
    return {"ok": True}


@api.get("/auth/me")
async def me(admin: dict = Depends(current_admin)):
    return admin

@api.post("/push/subscribe")
async def subscribe_push(body: PushSubscriptionIn, admin: dict = Depends(current_admin)):
    now = now_iso()
    await db.push_subscriptions.update_one(
        {"endpoint": body.endpoint},
        {
            "$set": {
                "endpoint": body.endpoint,
                "keys": body.keys.model_dump(),
                "admin_email": admin["email"],
                "updated_at": now,
            },
            "$setOnInsert": {"created_at": now},
        },
        upsert=True,
    )
    return {"ok": True}

@api.post("/auth/refresh")
async def refresh(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="Non autenticata")
    payload = decode_token(token, "refresh")
    user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
    if not user:
        raise HTTPException(status_code=401, detail="Utente non trovato")
    set_auth_cookies(response, create_access_token(str(user["_id"]), user["email"]))
    return {"ok": True}


@api.post("/auth/change-password")
async def change_password(body: PasswordIn, admin: dict = Depends(current_admin)):
    user = await db.users.find_one({"_id": ObjectId(admin["id"])})
    if not verify_password(body.current_password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="La password attuale non è corretta")
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"password_hash": hash_password(body.new_password)}})
    return {"ok": True}


@api.get("/articles")
async def list_articles(country: str = "albania", admin: Optional[dict] = Depends(optional_admin)):
    query = {"country": country, "deleted": {"$ne": True}}
    if not admin:
        query["published"] = True
    docs = await db.articles.find(query, {"content_html": 0}).sort("created_at", -1).to_list(200)
    return [Article.from_mongo({**d, "content_html": ""}).model_dump() for d in docs]


@api.get("/articles/by-id/{article_id}")
async def get_article_by_id(article_id: str, admin: dict = Depends(current_admin)):
    if not ObjectId.is_valid(article_id):
        raise HTTPException(status_code=404, detail="Articolo non trovato")
    doc = await db.articles.find_one({"_id": ObjectId(article_id), "deleted": {"$ne": True}})
    if not doc:
        raise HTTPException(status_code=404, detail="Articolo non trovato")
    return Article.from_mongo(doc).model_dump()


@api.get("/articles/{slug}")
async def get_article(slug: str, admin: Optional[dict] = Depends(optional_admin)):
    doc = await db.articles.find_one({"slug": slug, "deleted": {"$ne": True}})
    if not doc or (not doc.get("published") and not admin):
        raise HTTPException(status_code=404, detail="Articolo non trovato")
    return Article.from_mongo(doc).model_dump()


async def unique_slug(title: str, exclude_id: Optional[ObjectId] = None) -> str:
    base = slugify(title)
    if base in RESERVED_SLUGS:
        base = f"{base}-1"
    slug, n = base, 2
    while await db.articles.find_one({"slug": slug, "_id": {"$ne": exclude_id}}):
        slug, n = f"{base}-{n}", n + 1
    return slug


@api.post("/articles")
async def create_article(body: ArticleIn, admin: dict = Depends(current_admin)):
    ts = now_iso()
    article = Article(**body.model_dump(), slug=await unique_slug(body.title), created_at=ts, updated_at=ts)
    res = await db.articles.insert_one(article.to_mongo())
    article.id = str(res.inserted_id)
    return article.model_dump()


@api.put("/articles/{article_id}")
async def update_article(article_id: str, body: ArticleIn, admin: dict = Depends(current_admin)):
    if not ObjectId.is_valid(article_id):
        raise HTTPException(status_code=404, detail="Articolo non trovato")
    oid = ObjectId(article_id)
    if not await db.articles.find_one({"_id": oid, "deleted": {"$ne": True}}):
        raise HTTPException(status_code=404, detail="Articolo non trovato")
    update = {**body.model_dump(), "slug": await unique_slug(body.title, oid), "updated_at": now_iso()}
    await db.articles.update_one({"_id": oid}, {"$set": update})
    return Article.from_mongo(await db.articles.find_one({"_id": oid})).model_dump()


@api.delete("/articles/{article_id}")
async def delete_article(article_id: str, admin: dict = Depends(current_admin)):
    if not ObjectId.is_valid(article_id):
        raise HTTPException(status_code=404, detail="Articolo non trovato")
    res = await db.articles.update_one({"_id": ObjectId(article_id), "deleted": {"$ne": True}}, {"$set": {"deleted": True, "published": False, "updated_at": now_iso()}})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Articolo non trovato")
    return {"ok": True}


async def page_default_title(slug: str) -> str:
    if slug == "cosa-porto-con-me":
        return "Cosa porto con me"
    if slug.startswith("zaino-"):
        c = await db.countries.find_one({"slug": slug[6:]})
        if c:
            return f"Cosa ho portato in {c['name']}"
    raise HTTPException(status_code=404, detail="Pagina non trovata")


@api.get("/pages/{slug}")
async def get_page(slug: str):
    title = await page_default_title(slug)
    doc = await db.pages.find_one({"slug": slug})
    if not doc:
        sections = [PackSection(title=t) for t in DEFAULT_SECTIONS] if slug.startswith("zaino-") else []
        return Page(slug=slug, title=title, sections=sections).model_dump()
    return Page.from_mongo(doc).model_dump()


@api.put("/pages/{slug}")
async def update_page(slug: str, body: PageIn, admin: dict = Depends(current_admin)):
    title = await page_default_title(slug)
    page = Page(slug=slug, title=body.title or title, intro_html=body.intro_html, sections=body.sections, updated_at=now_iso())
    await db.pages.update_one({"slug": slug}, {"$set": page.to_mongo()}, upsert=True)
    return Page.from_mongo(await db.pages.find_one({"slug": slug})).model_dump()


@api.get("/countries")
async def list_countries(admin: Optional[dict] = Depends(optional_admin)):
    query = {} if admin else {"hidden": {"$ne": True}}
    docs = await db.countries.find(query).sort("letter", 1).to_list(300)
    return [Country.from_mongo(d).model_dump() for d in docs]


@api.get("/countries/{slug}")
async def get_country(slug: str, admin: Optional[dict] = Depends(optional_admin)):
    doc = await db.countries.find_one({"slug": slug})
    if not doc or (doc.get("hidden") and not admin):
        raise HTTPException(status_code=404, detail="Paese non trovato")
    return Country.from_mongo(doc).model_dump()


@api.post("/countries")
async def create_country(body: CountryIn, admin: dict = Depends(current_admin)):
    if await db.countries.find_one({"map_id": body.map_id}):
        raise HTTPException(status_code=400, detail="Questo paese è già nell'elenco")
    slug = slugify(body.name)
    if slug in RESERVED_SLUGS or await db.countries.find_one({"slug": slug}):
        slug = f"{slug}-{body.map_id.lower()}"
    country = Country(**body.model_dump(), slug=slug, created_at=now_iso())
    country.letter = country.letter.upper()
    res = await db.countries.insert_one(country.to_mongo())
    country.id = str(res.inserted_id)
    return country.model_dump()


@api.put("/countries/{country_id}")
async def update_country(country_id: str, body: CountryIn, admin: dict = Depends(current_admin)):
    if not ObjectId.is_valid(country_id):
        raise HTTPException(status_code=404, detail="Paese non trovato")
    oid = ObjectId(country_id)
    doc = await db.countries.find_one({"_id": oid})
    if not doc:
        raise HTTPException(status_code=404, detail="Paese non trovato")
    update = {"letter": body.letter.upper(), "cover_url": body.cover_url, "tagline": body.tagline, "hidden": body.hidden, "name": body.name}
    await db.countries.update_one({"_id": oid}, {"$set": update})
    return Country.from_mongo(await db.countries.find_one({"_id": oid})).model_dump()


@api.post("/clicks")
async def track_click(body: ClickIn):
    await db.clicks.insert_one({**body.model_dump(), "created_at": now_iso()})
    return {"ok": True}


@api.get("/clicks/stats")
async def click_stats(days: int = 0, admin: dict = Depends(current_admin)):
    match = {"created_at": {"$gte": (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()}} if days > 0 else {}
    pipeline = [
        {"$match": match},
        {"$sort": {"created_at": -1}},
        {"$group": {"_id": "$url", "count": {"$sum": 1}, "label": {"$first": "$label"}, "last": {"$first": "$created_at"},
                    "pages": {"$addToSet": "$page"}, "sources": {"$addToSet": "$source"}}},
        {"$sort": {"count": -1}},
        {"$limit": 200},
    ]
    rows = await db.clicks.aggregate(pipeline).to_list(200)
    total = sum(r["count"] for r in rows)
    return {"total": total, "items": [{"url": r["_id"], "count": r["count"], "label": r.get("label") or "", "last": r["last"],
                                          "pages": [p for p in r["pages"] if p][:5], "sources": [s for s in r["sources"] if s]} for r in rows]}


@api.post("/views")
async def track_view(body: PageViewIn, admin: Optional[dict] = Depends(optional_admin)):
    if admin:
        return {"ok": True, "skipped": "admin"}
    clean_path = body.path.strip()[:300] or "/"
    await db.pageviews.insert_one({
        "path": clean_path,
        "visitor_id": body.visitor_id.strip()[:100],
        "created_at": now_iso(),
    })
    return {"ok": True}


@api.get("/views/stats")
async def view_stats(days: int = 30, admin: dict = Depends(current_admin)):
    match = (
        {"created_at": {"$gte": (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()}}
        if days > 0
        else {}
    )
    total_views = await db.pageviews.count_documents(match)

    unique_pipeline = [
        {"$match": {**match, "visitor_id": {"$ne": ""}}},
        {"$group": {"_id": "$visitor_id"}},
        {"$count": "unique_visitors"},
    ]
    unique_res = await db.pageviews.aggregate(unique_pipeline).to_list(1)
    unique_visitors = unique_res[0]["unique_visitors"] if unique_res else total_views

    pages_pipeline = [
        {"$match": match},
        {"$sort": {"created_at": -1}},
        {
            "$group": {
                "_id": "$path",
                "count": {"$sum": 1},
                "last": {"$first": "$created_at"},
            }
        },
        {"$sort": {"count": -1}},
        {"$limit": 50},
    ]
    pages_rows = await db.pageviews.aggregate(pages_pipeline).to_list(50)

    daily_pipeline = [
        {"$match": match},
        {"$project": {"day": {"$substr": ["$created_at", 0, 10]}}},
        {"$group": {"_id": "$day", "count": {"$sum": 1}}},
        {"$sort": {"_id": -1}},
        {"$limit": 30},
    ]
    daily_rows = await db.pageviews.aggregate(daily_pipeline).to_list(30)

    return {
        "total_views": total_views,
        "unique_visitors": unique_visitors,
        "pages": [
            {"path": r["_id"], "count": r["count"], "last": r["last"]}
            for r in pages_rows
        ],
        "daily": [
            {"day": r["_id"], "count": r["count"]}
            for r in reversed(daily_rows)
        ],
    }

def _serialize_comment(d: dict, include_private: bool = False) -> dict:
    item = {
        "id": str(d["_id"]),
        "article_slug": d.get("article_slug", ""),
        "parent_id": d.get("parent_id") or None,
        "author_name": d.get("author_name", "Lettore"),
        "website": d.get("website", ""),
        "content": d.get("content", ""),
        "is_author": bool(d.get("is_author", False)),
        "approved": bool(d.get("approved", False)),
        "created_at": d.get("created_at", ""),
    }
    if include_private:
        item["email"] = d.get("email", "")
        item["notify_updates"] = bool(d.get("notify_updates", False))
    return item


@api.get("/articles/{slug}/comments")
async def list_comments(slug: str):
    docs = (
        await db.comments.find(
            {"article_slug": slug, "approved": True, "deleted": {"$ne": True}}
        )
        .sort("created_at", 1)
        .to_list(300)
    )
    return [_serialize_comment(d, include_private=False) for d in docs]


@api.post("/articles/{slug}/comments")
async def create_comment(
    slug: str,
    body: CommentIn,
    request: Request,
    admin: Optional[dict] = Depends(optional_admin),
):
    if body.honeypot.strip():
        return {"ok": True, "approved": False}

    if not body.accept_terms:
        raise HTTPException(status_code=400, detail="Devi accettare l'informativa per inviare il commento.")

    article = await db.articles.find_one({"slug": slug, "deleted": {"$ne": True}})
    if not article or (not article.get("published") and not admin):
        raise HTTPException(status_code=404, detail="Articolo non trovato")

    name = body.author_name.strip()
    text = body.content.strip()
    if not name or not text:
        raise HTTPException(status_code=400, detail="Inserisci nome e commento")

    if not admin:
        ip = request.client.host if request.client else "unknown"
        cutoff = (datetime.now(timezone.utc) - timedelta(seconds=45)).isoformat()
        recent = await db.comments.find_one({"ip": ip, "created_at": {"$gte": cutoff}})
        if recent:
            raise HTTPException(status_code=429, detail="Attendi qualche secondo prima di inviare un altro commento.")
    else:
        ip = "admin"

    parent_id_clean = None
    if body.parent_id:
        if not admin:
            raise HTTPException(status_code=403, detail="Solo l'autrice può rispondere ai commenti.")
        if not ObjectId.is_valid(body.parent_id):
            raise HTTPException(status_code=400, detail="Commento di riferimento non valido")
        parent_doc = await db.comments.find_one(
            {"_id": ObjectId(body.parent_id), "article_slug": slug, "deleted": {"$ne": True}}
        )
        if not parent_doc:
            raise HTTPException(status_code=404, detail="Commento a cui rispondere non trovato")
        parent_id_clean = str(parent_doc["_id"])
  
    is_author_comment = bool(admin)
    doc = {
        "article_slug": slug,
        "parent_id": parent_id_clean,
        "author_name": (admin.get("name") or name) if admin else name,
        "email": str(body.email).strip().lower() if body.email else "",
        "website": _normalize_website(body.website),
        "content": text,
        "notify_updates": bool(body.notify_updates),
        "is_author": is_author_comment,
        "approved": is_author_comment,
        "ip": ip,
        "created_at": now_iso(),
    }
    res = await db.comments.insert_one(doc)
    if doc["email"]:
        await _upsert_contact(
            doc["email"],
            name=doc["author_name"],
            website=doc["website"],
            source="comment",
            article_slug=slug,
            newsletter_opt_in=bool(body.notify_updates),
        )
    doc["_id"] = res.inserted_id
    if not is_author_comment:
        asyncio.create_task(_notify_new_comment(slug, doc["author_name"], doc["content"]))
    return _serialize_comment(doc, include_private=is_author_comment)


@api.get("/articles/{slug}/comments/pending")
async def list_pending_comments(slug: str, admin: dict = Depends(current_admin)):
    docs = (
        await db.comments.find(
            {"article_slug": slug, "approved": {"$ne": True}, "deleted": {"$ne": True}}
        )
        .sort("created_at", -1)
        .to_list(200)
    )
    return [_serialize_comment(d, include_private=True) for d in docs]


@api.patch("/comments/{comment_id}/approve")
async def approve_comment(comment_id: str, admin: dict = Depends(current_admin)):
    if not ObjectId.is_valid(comment_id):
        raise HTTPException(status_code=404, detail="Commento non trovato")
    res = await db.comments.update_one(
        {"_id": ObjectId(comment_id), "deleted": {"$ne": True}},
        {"$set": {"approved": True, "approved_at": now_iso()}},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Commento non trovato")
    return {"ok": True, "approved": True}


@api.delete("/comments/{comment_id}")
async def delete_comment(comment_id: str, admin: dict = Depends(current_admin)):
    if not ObjectId.is_valid(comment_id):
        raise HTTPException(status_code=404, detail="Commento non trovato")
    res = await db.comments.update_one(
        {"_id": ObjectId(comment_id)},
        {"$set": {"deleted": True, "deleted_at": now_iso()}},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Commento non trovato")
    return {"ok": True}

@api.post("/newsletter/subscribe")
async def subscribe_newsletter(body: NewsletterIn):
    if body.honeypot.strip():
        return {"ok": True}
    await _upsert_contact(body.email, source="newsletter", newsletter_opt_in=True)
    return {"ok": True, "message": "Iscrizione registrata. Grazie!"}


@api.get("/contacts")
async def list_contacts(
    only_newsletter: bool = False,
    admin: dict = Depends(current_admin),
):
    query = {"newsletter_opt_in": True} if only_newsletter else {}
    docs = await db.contacts.find(query).sort("updated_at", -1).to_list(1000)
    return [
        {
            "id": str(d["_id"]),
            "email": d.get("email", ""),
            "name": d.get("name", ""),
            "website": d.get("website", ""),
            "newsletter_opt_in": bool(d.get("newsletter_opt_in", False)),
            "sources": d.get("sources") or [],
            "article_slug": d.get("article_slug", ""),
            "created_at": d.get("created_at", ""),
            "updated_at": d.get("updated_at", ""),
        }
        for d in docs
    ]


@api.delete("/contacts/{contact_id}")
async def delete_contact(contact_id: str, admin: dict = Depends(current_admin)):
    if not ObjectId.is_valid(contact_id):
        raise HTTPException(status_code=404, detail="Contatto non trovato")
    res = await db.contacts.delete_one({"_id": ObjectId(contact_id)})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Contatto non trovato")
    return {"ok": True}

TAG_RE = re.compile(r"<[^>]+>")


@api.get("/search")
async def search(q: str = "", admin: Optional[dict] = Depends(optional_admin)):
    q = q.strip()[:80]
    if len(q) < 2:
        return []
    rx = {"$regex": re.escape(q), "$options": "i"}
    query = {"deleted": {"$ne": True}, "$or": [{"title": rx}, {"excerpt": rx}, {"content_html": rx}]}
    if not admin:
        query["published"] = True
    docs = await db.articles.find(query).sort("created_at", -1).to_list(100)
    names = {c["slug"]: c for c in await db.countries.find({}).to_list(300)}
    out = []
    for d in docs:
        c = names.get(d.get("country"))
        if not c or (c.get("hidden") and not admin):
            continue
        text = TAG_RE.sub(" ", d.get("content_html") or "")
        text = re.sub(r"\s+", " ", f"{d.get('excerpt') or ''} {text}").strip()
        pos = text.lower().find(q.lower())
        if pos < 0 and q.lower() not in d["title"].lower():
            continue
        snippet = text[max(0, pos - 60): pos + 120] if pos >= 0 else text[:160]
        out.append({"title": d["title"], "slug": d["slug"], "country": d["country"], "country_name": c["name"], "letter": c["letter"],
                    "cover_url": d.get("cover_url") or "", "created_at": d["created_at"], "published": d.get("published", False),
                    "snippet": ("…" if pos > 60 else "") + snippet + ("…" if len(text) > pos + 120 else "")})
    return out[:20]


@api.get("/settings")
async def get_settings():
    doc = await db.settings.find_one({"key": "site"}) or {}
    return {
        "affiliate_notice": doc.get("affiliate_notice") or DEFAULT_NOTICE,
        "gallery_photos": doc.get("gallery_photos"),
        "full_gallery_photos": doc.get("full_gallery_photos"),
    }


@api.put("/settings")
async def update_settings(body: SettingsIn, admin: dict = Depends(current_admin)):
    update = {}
    if body.affiliate_notice is not None:
        update["affiliate_notice"] = body.affiliate_notice
    if body.gallery_photos is not None:
        update["gallery_photos"] = [p.model_dump() for p in body.gallery_photos]
    if body.full_gallery_photos is not None:
        update["full_gallery_photos"] = [p.model_dump() for p in body.full_gallery_photos]
    if update:
        await db.settings.update_one({"key": "site"}, {"$set": update}, upsert=True)
    saved = await db.settings.find_one({"key": "site"}) or {}
    return {
        "affiliate_notice": saved.get("affiliate_notice") or DEFAULT_NOTICE,
        "gallery_photos": saved.get("gallery_photos"),
        "full_gallery_photos": saved.get("full_gallery_photos"),
    }


ALLOWED_PREFIXES = ("image/", "video/", "audio/")
MAX_UPLOAD = 150 * 1024 * 1024


@api.post("/upload")
async def upload(file: UploadFile = File(...), admin: dict = Depends(current_admin)):
    ctype = file.content_type or ""
    if not ctype.startswith(ALLOWED_PREFIXES):
        raise HTTPException(status_code=400, detail="Puoi caricare solo immagini, video o audio")
    data = await file.read()
    if len(data) > MAX_UPLOAD:
        raise HTTPException(status_code=400, detail="File troppo grande (max 150 MB)")
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in (file.filename or "") else "bin"
    path = f"{APP_NAME}/uploads/{uuid.uuid4()}.{ext}"
    result = await asyncio.to_thread(put_object, path, data, ctype)
    await db.files.insert_one({"storage_path": result["path"], "original_filename": file.filename, "content_type": ctype,
                               "size": result.get("size", len(data)), "is_deleted": False, "created_at": now_iso()})
    base_url = os.environ.get("BACKEND_URL", "https://alice-nowhere-project.onrender.com").rstrip("/")
    return {"url": f"{base_url}/api/files/{result['path']}", "content_type": ctype, "name": file.filename}


@api.get("/files/{path:path}")
async def serve_file(path: str, request: Request):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record:
        raise HTTPException(status_code=404, detail="File non trovato")
    data, _ = await asyncio.to_thread(get_object, path)
    ctype = record.get("content_type") or "application/octet-stream"
    headers = {"Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000"}
    rng = request.headers.get("range")
    if rng and rng.startswith("bytes="):
        start_s, _, end_s = rng[6:].partition("-")
        start = int(start_s) if start_s else 0
        end = int(end_s) if end_s else len(data) - 1
        end = min(end, len(data) - 1)
        headers["Content-Range"] = f"bytes {start}-{end}/{len(data)}"
        return Response(content=data[start:end + 1], status_code=206, media_type=ctype, headers=headers)
    return Response(content=data, media_type=ctype, headers=headers)


app.include_router(api)

raw_origins = os.environ.get("FRONTEND_URL", "")
allowed_origins = [
    origin.strip().rstrip("/")
    for origin in raw_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


async def seed_admin() -> None:
    email = os.environ["ADMIN_EMAIL"].lower()
    if await db.users.find_one({"email": email}) is None:
        await db.users.insert_one({"email": email, "password_hash": hash_password(os.environ["ADMIN_PASSWORD"]),
                                   "name": "Alice", "role": "admin", "created_at": now_iso()})


async def seed_albania() -> None:
    if await db.countries.count_documents({}) == 0:
        await db.countries.insert_one(Country(slug="albania", map_id="008", name="Albania", letter="A", cover_url="/img/p3.jpg",
                                              tagline="La prima tappa del viaggio", created_at=now_iso()).to_mongo())


@app.on_event("startup")
async def startup():
    app.state.index_task = asyncio.create_task(ensure_indexes())
    await seed_admin()
    await seed_albania()
    try:
        await asyncio.to_thread(init_storage)
        logger.info("Storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
