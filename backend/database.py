"""
database.py
────────────────────────────────────────────────────────────────────────────────
SQLite database layer using SQLAlchemy.
Stores every scan so the dashboard can show history & analytics.
"""

import datetime
from sqlalchemy import (
    create_engine, Column, Integer, String,
    Float, Boolean, DateTime, Text,
)
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = "sqlite:///./phishing_detector.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class ScanRecord(Base):
    __tablename__ = "scan_records"

    id               = Column(Integer, primary_key=True, index=True)
    url              = Column(Text, nullable=False)
    is_phishing      = Column(Boolean, nullable=False)
    confidence       = Column(Float, nullable=False)   # 0.0 – 1.0
    risk_level       = Column(String(10), nullable=False)  # LOW / MEDIUM / HIGH
    heuristic_score  = Column(Integer, default=0)
    scan_duration_ms = Column(Float, default=0.0)
    features_json    = Column(Text, nullable=True)     # JSON blob
    created_at       = Column(DateTime, default=datetime.datetime.utcnow)


def create_tables():
    Base.metadata.create_all(bind=engine)


def get_db():
    """FastAPI dependency that yields a DB session and closes it after use."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()