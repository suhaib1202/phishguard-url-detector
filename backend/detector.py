"""
detector.py
────────────────────────────────────────────────────────────────────────────────
Core detection engine.
Combines:
  1. Random Forest ML model (trained on URL features)
  2. Hard-coded rule engine (instant red-flags)
  3. Optional VirusTotal API enrichment
"""

import os
import json
import time
import joblib
import numpy as np
import requests
from typing import Optional
from feature_extractor import extract_features, FEATURE_DESCRIPTIONS

# ── Load ML artefacts (lazy-cached at module level) ───────────────────────
_model          = None
_scaler         = None
_feature_cols   = None


def _load_model():
    global _model, _scaler, _feature_cols
    if _model is None:
        try:
            _model        = joblib.load("model.pkl")
            _scaler       = joblib.load("scaler.pkl")
            _feature_cols = joblib.load("feature_columns.pkl")
            print("✅  ML model loaded successfully.")
        except FileNotFoundError:
            print("⚠️   model.pkl not found – run: python model_trainer.py")


_load_model()


# ── Hard rules (instant override) ─────────────────────────────────────────
def _hard_rules(features: dict) -> Optional[tuple]:
    """
    Returns (is_phishing, confidence, reason) if a hard rule triggers,
    else returns None to fall through to the ML model.
    """
    if features["has_ip_in_host"]:
        return True, 0.97, "IP address used as hostname — classic phishing pattern"
    if features["num_at"] > 0:
        return True, 0.95, "@ symbol in URL hides true destination domain"
    if features["is_shortener"]:
        return True, 0.80, "URL shortener detected — destination unknown"
    if features["suspicious_tld"] and features["phish_kw_count"] >= 2:
        return True, 0.93, "Suspicious TLD combined with multiple phishing keywords"
    if features["brand_in_sub"] and not features["is_https"]:
        return True, 0.91, "Brand name in subdomain over plain HTTP"
    if features["url_length"] > 200:
        return True, 0.75, "Extremely long URL often used to hide true path"
    return None


# ── VirusTotal enrichment (optional) ──────────────────────────────────────
VT_API_KEY = os.getenv("VIRUSTOTAL_API_KEY", "")


def _check_virustotal(url: str) -> dict:
    """Query VirusTotal API for community threat intel."""
    if not VT_API_KEY:
        return {"available": False, "message": "No VirusTotal API key configured"}

    headers = {"x-apikey": VT_API_KEY}
    try:
        # Submit URL for analysis
        resp = requests.post(
            "https://www.virustotal.com/api/v3/urls",
            headers=headers,
            data={"url": url},
            timeout=5,
        )
        if resp.status_code != 200:
            return {"available": False, "message": "VT API error"}

        analysis_id = resp.json()["data"]["id"]

        # Get report
        report = requests.get(
            f"https://www.virustotal.com/api/v3/analyses/{analysis_id}",
            headers=headers,
            timeout=8,
        ).json()

        stats = report.get("data", {}).get("attributes", {}).get("stats", {})
        return {
            "available": True,
            "malicious":   stats.get("malicious",   0),
            "suspicious":  stats.get("suspicious",  0),
            "undetected":  stats.get("undetected",  0),
            "harmless":    stats.get("harmless",     0),
            "total_votes": sum(stats.values()),
        }
    except Exception as exc:
        return {"available": False, "message": str(exc)}


# ── Risk-level labelling ───────────────────────────────────────────────────
def _risk_label(confidence: float, is_phishing: bool) -> str:
    if not is_phishing:
        if confidence < 0.3:
            return "SAFE"
        return "LOW"
    if confidence < 0.6:
        return "MEDIUM"
    if confidence < 0.85:
        return "HIGH"
    return "CRITICAL"


# ── Public API ─────────────────────────────────────────────────────────────
def analyse_url(url: str, include_virustotal: bool = False) -> dict:
    """
    Full analysis pipeline.  Returns a rich result dict consumed by the API.
    """
    t0 = time.perf_counter()

    # 1. Extract features
    features = extract_features(url)

    # 2. Hard rules (fastest path)
    hard = _hard_rules(features)
    ml_used = False

    if hard:
        is_phishing, confidence, reason = hard
        explanation = reason
    elif _model is not None:
        # 3. ML model
        ml_used = True
        X = np.array([[features[c] for c in _feature_cols]])
        X_scaled = _scaler.transform(X)
        prob = float(_model.predict_proba(X_scaled)[0][1])
        is_phishing = prob >= 0.5
        confidence  = prob
        explanation = (
            "Machine Learning model analysed 34 URL features "
            f"and assigned a phishing probability of {prob:.1%}."
        )
    else:
        # 4. Pure heuristic fallback
        score = features["heuristic_score"]
        confidence  = min(score / 10, 1.0)
        is_phishing = score >= 4
        explanation = f"Rule-based engine scored {score}/10 red flags."

    elapsed_ms = (time.perf_counter() - t0) * 1000
    risk_level = _risk_label(confidence, is_phishing)

    # 5. Build human-readable red-flags list
    red_flags = []
    checks = {
        "has_ip_in_host":    "IP address used as domain name",
        "num_at":            "@ symbol redirects to different domain",
        "suspicious_tld":    "Suspicious top-level domain",
        "is_shortener":      "URL shortening service",
        "brand_in_sub":      "Known brand name in subdomain",
        "has_prefix_suffix": "Hyphen tricks in domain name",
        "phish_kw_count":    "Phishing keywords in URL",
        "has_obfuscation":   "Obfuscated / encoded characters",
        "double_slash_path": "Double slash in path",
        "port_in_url":       "Unusual port specified",
        "very_long_url":     "Excessively long URL",
    }
    for feat, desc in checks.items():
        val = features.get(feat, 0)
        if isinstance(val, (int, float)) and val > 0:
            red_flags.append(desc)

    # Positive signals
    green_flags = []
    if features["is_https"]:
        green_flags.append("HTTPS encrypted connection")
    if features["num_subdomains"] <= 1:
        green_flags.append("Simple subdomain structure")
    if features["url_length"] < 60:
        green_flags.append("Concise, clean URL")
    if features["phish_kw_count"] == 0:
        green_flags.append("No phishing keywords found")

    # 6. Feature breakdown for UI chart
    feature_chart = [
        {
            "name": FEATURE_DESCRIPTIONS.get(k, k),
            "key":  k,
            "value": v,
            "suspicious": v > 0 and k in checks,
        }
        for k, v in features.items()
        if k not in ("heuristic_score",)
    ]

    # 7. Optional VirusTotal
    vt_data = {}
    if include_virustotal:
        vt_data = _check_virustotal(url)

    return {
        "url":              url,
        "is_phishing":      is_phishing,
        "confidence":       round(confidence, 4),
        "risk_level":       risk_level,
        "explanation":      explanation,
        "ml_used":          ml_used,
        "red_flags":        red_flags,
        "green_flags":      green_flags,
        "heuristic_score":  features["heuristic_score"],
        "features":         features,
        "feature_chart":    feature_chart,
        "virustotal":       vt_data,
        "scan_duration_ms": round(elapsed_ms, 2),
    }