### File: backend/app/main.py (Updated)
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select

from app.core.config import settings
from app.core import security
from app.db.database import init_db, engine
from app.db.models import User, UserCreate
from app.api.router import api_router 

# --- Startup Function (Lifespan) ---
def create_first_admin_user():
    """Creates the first admin user on startup if one doesn't exist."""
    print("Checking for first admin user...")
    with Session(engine) as session:
        # Check if any user exists
        user = session.exec(select(User)).first()
        if not user:
            # --- THIS IS THE FIX ---
            # We are hardcoding the email and password to bypass the .env file bug
            admin_email = "admin@example.com"
            admin_password = "adminpass"
            
            print(f"No users found. Creating admin user: {admin_email}")
            admin_user = User(
                email=admin_email,
                hashed_password=security.get_password_hash(admin_password),
                full_name="Admin",
                is_active=True,
                is_admin=True,
            )
            # --- END FIX ---
            session.add(admin_user)
            session.commit()
            print("First admin user created successfully.")
        else:
            print("Admin user already exists. Skipping creation.")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # On startup
    print("Initializing database...")
    init_db()  # Create tables
    create_first_admin_user() # Create admin
    print("Startup complete.")
    yield
    # On shutdown
    print("Shutting down...")

# --- App Initialization ---
app = FastAPI(
    title=settings.APP_NAME,
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json"
)

# --- Middleware (CORS) ---
# Production mein '*' use karna dangerous ho sakta hai, lekin start mein easy hai.
# Behtar hai ke aap apna Domain/IP likhen.
app.add_middleware(
    CORSMiddleware,
    # Agar Domain hai to: ["https://yourdomain.com", "http://your_vps_ip"]
    # Filhal hum '*' rakh rahe hain taake koi error na aye.
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Include the API router ---
app.include_router(api_router, prefix="/api")

# --- Static Files & Health Check ---
@app.get("/health", tags=["Health"])
async def health_check():
    """Simple health check endpoint."""
    return {"status": "ok", "app_name": settings.APP_NAME}