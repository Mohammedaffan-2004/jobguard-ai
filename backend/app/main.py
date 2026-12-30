"""FastAPI application entry point for JobGuard AI."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.core.config import ALLOWED_ORIGINS
from app.services.data_store import store


@asynccontextmanager
async def lifespan(app: FastAPI):
    store.load_default_dataset()
    yield


app = FastAPI(
    title="JobGuard AI API",
    description="Intelligent Fake Job Detection System using NLP & Machine Learning — MCA Mini Project",
    version="1.0.0",
    lifespan=lifespan,
)

_wildcard_cors = "*" in ALLOWED_ORIGINS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if _wildcard_cors else ALLOWED_ORIGINS,
    allow_credentials=not _wildcard_cors,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)


@app.get("/", tags=["System"])
def root():
    return {"message": "JobGuard AI API is running", "docs": "/docs", "health": "/api/health"}
