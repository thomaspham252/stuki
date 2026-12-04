import asyncio
import logging
from contextlib import asynccontextmanager
from urllib.parse import urlsplit
from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import settings
from app.api.v1.router import api_router
from app.database.session import SessionLocal
from app.schemas.error import AppException
from app.services.payment_service import expire_overdue_sepay_orders

logger = logging.getLogger(__name__)
SEPAY_EXPIRY_CHECK_INTERVAL_SECONDS = 60


def _run_sepay_expiry_sweep() -> int:
    db = SessionLocal()
    try:
        return expire_overdue_sepay_orders(db)
    finally:
        db.close()


async def _sepay_expiry_worker():
    while True:
        try:
            await asyncio.sleep(SEPAY_EXPIRY_CHECK_INTERVAL_SECONDS)
            cancelled = await asyncio.to_thread(_run_sepay_expiry_sweep)
            if cancelled > 0:
                logger.info("Periodic sweep cancelled %d overdue SePay orders", cancelled)
        except asyncio.CancelledError:
            break
        except Exception:
            logger.exception("Error in periodic SePay expiry worker")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    task = asyncio.create_task(_sepay_expiry_worker())
    try:
        yield
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

CSRF_PROTECTED_METHODS = {"POST", "PUT", "PATCH", "DELETE"}
CSRF_EXEMPT_PATHS = {
    f"{settings.API_V1_STR}/auth/login",
    f"{settings.API_V1_STR}/auth/register",
    f"{settings.API_V1_STR}/auth/google",
}
CSRF_ALWAYS_PROTECTED_PATHS = {
    f"{settings.API_V1_STR}/orders",
}
ALLOWED_ORIGINS = {o.strip().rstrip("/") for o in settings.CORS_ORIGINS if o.strip()}


def _extract_request_origin(request: Request) -> str | None:
    origin = request.headers.get("origin")
    if origin:
        return origin.strip().rstrip("/")

    referer = request.headers.get("referer")
    if referer:
        parsed = urlsplit(referer.strip())
        if parsed.scheme and parsed.netloc:
            return f"{parsed.scheme}://{parsed.netloc}".rstrip("/")

    return None


@app.middleware("http")
async def csrf_origin_middleware(request: Request, call_next):
    """
    Enforce exact Origin/Referer match for state-changing requests carrying the
    auth cookie (access_token). Cannot be bypassed by also sending Authorization.
    Requests without the auth cookie (e.g. pure Bearer clients, webhooks) pass through.
    """
    orders_prefix = f"{settings.API_V1_STR}/orders"
    is_orders_write = (
        request.url.path == orders_prefix
        or request.url.path.startswith(f"{orders_prefix}/")
    )
    if (
        request.method in CSRF_PROTECTED_METHODS
        and request.url.path not in CSRF_EXEMPT_PATHS
        and (
            settings.AUTH_COOKIE_NAME in request.cookies
            or is_orders_write
        )
    ):
        req_origin = _extract_request_origin(request)
        if not req_origin or req_origin not in ALLOWED_ORIGINS:
            return JSONResponse(
                status_code=status.HTTP_403_FORBIDDEN,
                content={
                    "success": False,
                    "errors": [{"field": "general", "code": "CSRF_ORIGIN_FORBIDDEN"}],
                },
            )

    return await call_next(request)


# CORS configuration (outermost so even 403 CSRF responses get CORS headers)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(AppException)
async def app_exception_handler(request: Request, exc: AppException):
    """Handler for custom standardized application exceptions."""
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "errors": [{"field": exc.field, "code": exc.code}],
        },
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Handler for Pydantic schema validation errors returning standard envelope."""
    errors = []
    for err in exc.errors():
        loc = err.get("loc", [])
        field = str(loc[-1]) if loc else "general"
        err_type = err.get("type", "")

        if "missing" in err_type:
            code = "REQUIRED"
        elif "too_short" in err_type:
            code = "PASSWORD_TOO_SHORT" if "password" in field else "INVALID_FORMAT"
        else:
            code = "INVALID_FORMAT"

        errors.append({"field": field, "code": code})

    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={
            "success": False,
            "errors": errors,
        },
    )


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    """Catch-all for standard HTTP exceptions."""
    detail = exc.detail
    if isinstance(detail, list) and len(detail) > 0 and "field" in detail[0]:
        return JSONResponse(
            status_code=exc.status_code,
            content={"success": False, "errors": detail},
        )
    code = "UNAUTHORIZED" if exc.status_code == 401 else "UNKNOWN_ERROR"
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "errors": [{"field": "general", "code": code}],
        },
    )


# Mount API V1 Router
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/")
def root():
    return {
        "status": "online",
        "project": settings.PROJECT_NAME,
        "docs": "/docs",
    }
