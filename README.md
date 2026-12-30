# JobGuard AI — Intelligent Fake Job Detection System

An end-to-end **MCA Third-Semester Mini Project** built by transforming the **AcademIQ ML** React + FastAPI + Scikit-learn architecture into an NLP-powered employment scam detection platform.

## Key Features

1. **AI Job Scanner** — Paste complete job advertisements + optional metadata (company logo, screening questions, telecommuting, salary availability) and run live ML classification.
2. **Dual-Layer Risk & Explainability** — Displays calibrated **ML Fraud Probability** alongside a separate **Rule-Based Risk Score (0–100)**, specific red-flag indicators (upfront fees, personal email/WhatsApp, urgency, sensitive data requests), and **TF-IDF Keyword Explanations**.
3. **Multi-Model NLP Pipeline** — Trains and compares **Logistic Regression**, **Multinomial Naive Bayes**, **Random Forest**, and **Linear SVM** (with `CalibratedClassifierCV`) on the **Employment Scam Aegean Dataset (EMSCAD)** (`17,880` raw / `15,849` deduplicated job postings).
4. **SQLite Detection History** — Persists scanned job analyses in `backend/jobguard_history.db` with search, filter, sort, detail view, and delete.
5. **Fraud Analytics & Dataset Management** — Visualizes dataset class imbalance, company completeness gaps, description length patterns, and supports custom CSV validation/upload.
6. **Job Safety Reports** — Printable and downloadable individual safety reports plus CSV exports for scan history and ML evaluation metrics.

## Verified EMSCAD Benchmark Results (80/20 Stratified Split)

| Algorithm | Accuracy | Precision (Fraud) | Recall (Fraud) | F1-Score (Fraud) | ROC-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Linear SVM (Best)** | 98.23% | 88.39% | 69.72% | **77.95%** | **98.74%** |
| **Random Forest** | 97.85% | 87.76% | 60.56% | 71.67% | 98.28% |
| **Logistic Regression** | 95.71% | 51.25% | 86.62% | 64.40% | 98.48% |
| **Multinomial Naive Bayes** | 96.66% | 69.15% | 45.77% | 55.08% | 95.53% |

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS v4, Recharts, Axios, Lucide React
- **Backend:** Python 3.11, FastAPI, Uvicorn, Pydantic v2, SQLite (`sqlite3`)
- **ML / NLP:** Scikit-learn (`TfidfVectorizer`, `ColumnTransformer`, `Pipeline`, `LogisticRegression`, `MultinomialNB`, `RandomForestClassifier`, `LinearSVC` + `CalibratedClassifierCV`), Pandas, NumPy, Joblib
- **Testing:** Pytest + HTTPX (Backend), Vitest + React Testing Library (Frontend)

## Local Setup & Testing

```powershell
# 1. Backend
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
.\.venv\Scripts\python.exe -m pytest -v

# 2. Frontend
cd frontend
npm.cmd run dev
npm.cmd test
npm.cmd run build
```

## Deployment (Render + Vercel)

- **Backend (Render):** Uses `render.yaml` (`rootDir: backend`, `uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
- **Frontend (Vercel):** Uses `frontend/vercel.json` (`Root Directory: frontend`, set environment variable `VITE_API_URL=https://<your-render-url>/api`).
