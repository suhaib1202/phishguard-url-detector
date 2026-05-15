# 🛡️ PhishGuard — URL Phishing Detector

> A production-grade, ML-powered phishing URL detection system with a React dashboard, FastAPI backend, SQLite history, 34-feature extraction, and a Random Forest classifier.

![Python](https://img.shields.io/badge/Python-3.11-blue?style=flat-square&logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-0.104-green?style=flat-square&logo=fastapi)
![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react)
![scikit-learn](https://img.shields.io/badge/sklearn-RandomForest-orange?style=flat-square)
![Accuracy](https://img.shields.io/badge/Accuracy-~95.6%25-brightgreen?style=flat-square)

---

## ✨ Features

- **34-feature URL analysis** — structural, entropy, keyword, domain, and heuristic signals
- **Random Forest ML model** — ~95.6% accuracy, 0.98 ROC-AUC, 5-fold cross-validation
- **Hard-coded rule engine** — instant detection for IP hosts, @ symbols, URL shorteners
- **FastAPI REST API** — 6 endpoints with Swagger docs, CORS, Pydantic validation
- **React 18 dashboard** — Scanner, Dashboard (charts), History pages
- **SQLite persistence** — every scan stored and queryable
- **Bulk scanning** — analyse up to 20 URLs at once
- **Optional VirusTotal** — enrich scans with community threat intel

---

## 📸 Screenshots

### 🔍 Phishing URL Detected
![Phishing Detection](screenshots/screenshot1-phishing.png)

### ✅ Safe URL Result
![Safe URL](screenshots/screenshot2-safe.png)

### 📊 Analytics Dashboard
![Dashboard](screenshots/screenshot3-dashboard.png)

### 📋 Scan History
![History](screenshots/screenshot4-history.png)



## 🚀 Quick Start

### Backend
```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python model_trainer.py        # train the model (one-time)
uvicorn app:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## 🏗️ Architecture

```
Browser (React) → Vite Proxy → FastAPI → Detector (ML + Rules) → SQLite
```

---

## 📁 Project Structure

```
url-phishing-detector/
├── backend/
│   ├── app.py               # FastAPI server, 6 endpoints
│   ├── detector.py          # ML + rule engine
│   ├── feature_extractor.py # 34-feature URL analysis
│   ├── model_trainer.py     # Random Forest trainer
│   └── database.py          # SQLAlchemy + SQLite
└── frontend/
    └── src/
        ├── pages/           # Scanner, Dashboard, History
        ├── components/      # ConfidenceRing, FeatureTable, BulkScanner
        └── utils/           # Risk level helpers
```

---

## 🔬 The 34 Features

| Category | Features |
|---|---|
| Structural | url_length, path_length, num_dots, num_hyphens, num_slashes |
| Content | phish_kw_count, brand_in_sub, brand_in_path, is_shortener |
| Domain | has_ip_in_host, num_subdomains, suspicious_tld, has_prefix_suffix |
| Entropy | url_entropy, domain_entropy |
| Heuristic | heuristic_score (0–10 composite) + 10 individual flags |

---

## 📊 Model Performance

| Metric | Score |
|---|---|
| Accuracy | ~95.6% |
| ROC-AUC | ~0.98 |
| CV-AUC (5-fold) | 0.97 ± 0.009 |
| Precision (phishing) | ~0.95 |
| Recall (phishing) | ~0.96 |

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | Health check |
| POST | /api/scan | Analyse single URL |
| POST | /api/scan/bulk | Analyse up to 20 URLs |
| GET | /api/history | Paginated scan history |
| GET | /api/stats | Dashboard statistics |
| DELETE | /api/history/{id} | Delete a scan record |

---

## 🔑 Optional: VirusTotal Integration

Create `backend/.env`:
```
VIRUSTOTAL_API_KEY=your_free_api_key_here
```
Get a free key at [virustotal.com](https://virustotal.com). Each scan will now include results from 70+ antivirus engines.

---

## 🐳 Docker (Coming Soon)

```bash
docker-compose up --build
```

---

## 📄 License

MIT — Built for learning and demonstrating ML security tooling.
