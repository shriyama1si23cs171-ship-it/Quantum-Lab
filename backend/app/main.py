"""
Quantum Kernel Research Platform — FastAPI Application Entry Point
"""

import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.database.database import init_db
from app.api import datasets, experiments, quantum, reports

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "A research platform for investigating quantum kernel methods, "
        "bandwidth analysis, kernel concentration, and classical ML comparisons."
    ),
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# CORS middleware — allow frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(datasets.router)
app.include_router(experiments.router)
app.include_router(quantum.router)
app.include_router(reports.router)


@app.on_event("startup")
def on_startup():
    logger.info("Initializing database...")
    init_db()
    logger.info(f"{settings.APP_NAME} v{settings.APP_VERSION} started.")


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
    }


@app.get("/")
def root():
    return JSONResponse(content={
        "message": "Quantum Kernel Research Platform API",
        "docs": "/api/docs",
        "health": "/api/health",
    })
