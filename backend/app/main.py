from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os

from app.routers import auth, generate, history
from app.db.database import init_db

# Ensure static directory exists before mounting
os.makedirs("static", exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    os.makedirs("static", exist_ok=True)
    await init_db()
    yield


app = FastAPI(
    title="AI Banner Intelligence System",
    description="FastAPI backend for AI-powered banner generation",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS — restrict to frontend origin in production (Requirement 12.1)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # override via env in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(generate.router, tags=["generate"])
app.include_router(history.router, tags=["history"])

# Serve generated images
app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/health")
async def health_check():
    return {"status": "ok"}
