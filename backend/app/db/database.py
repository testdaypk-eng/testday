### File: backend/app/db/database.py
from sqlmodel import create_engine, Session, SQLModel
from app.core.config import settings
import logging

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create the database engine
try:
    engine = create_engine(
        settings.DATABASE_URL,
        echo=settings.DEBUG,  # Log SQL queries if in debug mode
        pool_pre_ping=True
    )
except Exception as e:
    logger.error(f"Failed to create database engine: {e}")
    raise

def init_db():
    """
    Initialize the database and create tables.
    """
    logger.info("Initializing database and creating tables...")
    try:
        # Import all models here so they are registered with SQLModel's metadata
        from app.db import models
        
        SQLModel.metadata.create_all(engine)
        logger.info("Database tables created successfully.")
    except Exception as e:
        logger.error(f"Error creating database tables: {e}")
        # In a real app, you might retry or exit
        raise

def get_session():
    """
    Dependency to get a database session.
    """
    with Session(engine) as session:
        yield session