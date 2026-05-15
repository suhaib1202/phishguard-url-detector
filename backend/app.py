"""
app.py  –  URL Phishing Detector  API
────────────────────────────────────────────────────────────────────────────────
FastAPI backend with:
  POST /api/scan          – analyse a single URL
  POST /api/scan/bulk     – analyse up to 20 URLs at once
  GET  /api/history       – paginated scan history
  GET  /api/stats         – dashboard statistics
  GET  /api/health        – health check
  DELETE /api/history/{id} – delete a record

Run:
    uvicorn app:app --reload --host 0.0.0.0 --port 8000
"""

import json
import datetime
from typing import List, Optional

from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl, field_validator
from sqlalchemy.orm import Session

from sqlalchemy import func, case

from database import create_tables, get_db, ScanRecord
from detector import analyse_url

# ── App setup ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="URL Phishing Detector API",
    description="ML-powered phishing URL detector with 34-feature extraction",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

create_tables()


# ── Pydantic schemas ───────────────────────────────────────────────────────
class ScanRequest(BaseModel):
    url: str
    include_virustotal: bool = False

    @field_validator("url")
    @classmethod
    def must_not_be_empty(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("URL must not be empty")
        return v


class BulkScanRequest(BaseModel):
    urls: List[str]
    include_virustotal: bool = False

    @field_validator("urls")
    @classmethod
    def max_20(cls, v):
        if len(v) > 20:
            raise ValueError("Maximum 20 URLs per bulk request")
        return v


# ── Endpoints ──────────────────────────────────────────────────────────────
@app.get("/api/health")
def health():
    return {"status": "ok", "timestamp": datetime.datetime.utcnow().isoformat()}


@app.post("/api/scan")
def scan_url(req: ScanRequest, db: Session = Depends(get_db)):
    """
    Analyse a single URL and persist the result.
    """
    try:
        result = analyse_url(req.url, include_virustotal=req.include_virustotal)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {exc}")

    # Persist to DB
    record = ScanRecord(
        url              = req.url,
        is_phishing      = result["is_phishing"],
        confidence       = result["confidence"],
        risk_level       = result["risk_level"],
        heuristic_score  = result["heuristic_score"],
        scan_duration_ms = result["scan_duration_ms"],
        features_json    = json.dumps(result["features"]),
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    result["record_id"] = record.id
    return result


@app.post("/api/scan/bulk")
def bulk_scan(req: BulkScanRequest, db: Session = Depends(get_db)):
    """
    Analyse up to 20 URLs in one shot.
    Returns a list of results in the same order.
    """
    results = []
    for url in req.urls:
        try:
            result = analyse_url(url, include_virustotal=req.include_virustotal)
        except Exception as exc:
            result = {"url": url, "error": str(exc)}

        if "error" not in result:
            record = ScanRecord(
                url              = url,
                is_phishing      = result["is_phishing"],
                confidence       = result["confidence"],
                risk_level       = result["risk_level"],
                heuristic_score  = result["heuristic_score"],
                scan_duration_ms = result["scan_duration_ms"],
                features_json    = json.dumps(result["features"]),
            )
            db.add(record)

        results.append(result)

    db.commit()

    total     = len(results)
    phishing  = sum(1 for r in results if r.get("is_phishing"))
    return {
        "total":    total,
        "phishing": phishing,
        "safe":     total - phishing,
        "results":  results,
    }


@app.get("/api/history")
def get_history(
    page:     int = Query(default=1, ge=1),
    per_page: int = Query(default=10, ge=1, le=100),
    risk:     Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Return paginated scan history, optionally filtered by risk level."""
    q = db.query(ScanRecord).order_by(ScanRecord.created_at.desc())
    if risk:
        q = q.filter(ScanRecord.risk_level == risk.upper())

    total   = q.count()
    records = q.offset((page - 1) * per_page).limit(per_page).all()

    return {
        "total":    total,
        "page":     page,
        "per_page": per_page,
        "pages":    (total + per_page - 1) // per_page,
        "records": [
            {
                "id":           r.id,
                "url":          r.url,
                "is_phishing":  r.is_phishing,
                "confidence":   r.confidence,
                "risk_level":   r.risk_level,
                "heuristic_score": r.heuristic_score,
                "scan_duration_ms": r.scan_duration_ms,
                "created_at":   r.created_at.isoformat() if r.created_at else None,
            }
            for r in records
        ],
    }


@app.get("/api/stats")
def get_stats(db: Session = Depends(get_db)):
    """Dashboard statistics — totals, risk breakdown, recent trend."""
    from sqlalchemy import func

    total    = db.query(ScanRecord).count()
    phishing = db.query(ScanRecord).filter(ScanRecord.is_phishing == True).count()
    safe     = total - phishing

    # Risk breakdown
    risk_q = (
        db.query(ScanRecord.risk_level, func.count(ScanRecord.id))
        .group_by(ScanRecord.risk_level)
        .all()
    )
    risk_breakdown = {lvl: cnt for lvl, cnt in risk_q}

    # Last 7 days daily counts
    seven_days_ago = datetime.datetime.utcnow() - datetime.timedelta(days=7)
    daily_q = (
        db.query(
            func.date(ScanRecord.created_at).label("day"),
            func.count(ScanRecord.id).label("total"),
            func.sum(
                case((ScanRecord.is_phishing == True, 1), else_=0)
            ).label("phishing"),
        )
        .filter(ScanRecord.created_at >= seven_days_ago)
        .group_by(func.date(ScanRecord.created_at))
        .order_by("day")
        .all()
    )

    avg_confidence = (
        db.query(func.avg(ScanRecord.confidence))
        .filter(ScanRecord.is_phishing == True)
        .scalar() or 0.0
    )

    return {
        "total":           total,
        "phishing":        phishing,
        "safe":            safe,
        "phishing_rate":   round(phishing / max(total, 1) * 100, 1),
        "risk_breakdown":  risk_breakdown,
        "avg_confidence":  round(float(avg_confidence), 4),
        "daily_trend":     [
            {"day": str(row[0]), "total": row[1], "phishing": row[2] or 0}
            for row in daily_q
        ],
    }


@app.delete("/api/history/{record_id}")
def delete_record(record_id: int, db: Session = Depends(get_db)):
    record = db.query(ScanRecord).filter(ScanRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()
    return {"message": f"Record {record_id} deleted"}