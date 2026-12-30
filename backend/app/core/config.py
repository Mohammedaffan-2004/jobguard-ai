import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
PROJECT_ROOT = BASE_DIR.parent

DATASET_DIR = PROJECT_ROOT / "dataset"
MODELS_DIR = BASE_DIR / "models"
UPLOADS_DIR = BASE_DIR / "uploads"

DEFAULT_DATASET_CSV = (
    DATASET_DIR / "fake_job_postings.csv"
    if (DATASET_DIR / "fake_job_postings.csv").exists()
    else DATASET_DIR / "fake_job_postings.csv.gz"
)
SAMPLE_DATASET_CSV = DATASET_DIR / "sample_fake_job_postings.csv.gz"
MODEL_PIPELINE_PATH = MODELS_DIR / "fake_job_pipeline.joblib"
EVAL_RESULTS_PATH = MODELS_DIR / "model_evaluation.joblib"
SQLITE_DB_PATH = BASE_DIR / "jobguard_history.db"

for _d in (DATASET_DIR, MODELS_DIR, UPLOADS_DIR):
    _d.mkdir(parents=True, exist_ok=True)

_default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
_env_origins = [
    o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()
]
ALLOWED_ORIGINS = _default_origins + _env_origins

REQUIRED_JOB_COLUMNS = [
    "title",
    "description",
    "fraudulent",
]

TEXT_COLUMNS = [
    "title",
    "company_profile",
    "description",
    "requirements",
    "benefits",
]

METADATA_COLUMNS = [
    "telecommuting",
    "has_company_logo",
    "has_questions",
    "has_salary_info",
    "text_length",
]
