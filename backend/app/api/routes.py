"""FastAPI REST endpoints for JobGuard AI."""

from __future__ import annotations

import io
from typing import List

import pandas as pd
from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import StreamingResponse

from app.core.config import DEFAULT_DATASET_CSV, SAMPLE_DATASET_CSV, UPLOADS_DIR
from app.preprocessing.validator import validate_job_csv
from app.schemas.job_models import (
    BatchScanResponse,
    DashboardSummary,
    DatasetInfoResponse,
    DatasetValidationReport,
    FraudAnalyticsResponse,
    HealthResponse,
    JobHistoryItem,
    JobScanRequest,
    JobScanResponse,
    MultiModelEvaluationResponse,
    TrainClassificationRequest,
)
from app.services.data_store import store

router = APIRouter(prefix="/api")


def _ensure_loaded() -> None:
    if not store.is_loaded:
        raise HTTPException(status_code=404, detail="No job dataset loaded.")


@router.get("/health", response_model=HealthResponse, tags=["System"])
def health_check() -> HealthResponse:
    return HealthResponse(
        dataset_loaded=store.is_loaded,
        dataset_name=store.dataset_name,
        total_jobs=int(len(store.df)) if store.is_loaded else 0,
        best_model=store.eval_response.best_model if store.eval_response else None,
        models_trained=store.eval_response is not None,
    )


@router.get("/dataset/info", response_model=DatasetInfoResponse, tags=["Dataset"])
def dataset_info() -> DatasetInfoResponse:
    _ensure_loaded()
    cols = [c for c in store.df.columns if c not in ("combined_text", "text_length")]
    preview = store.df[cols].head(12).fillna("").to_dict(orient="records")
    for rec in preview:
        for k, v in rec.items():
            if isinstance(v, str) and len(v) > 100:
                rec[k] = v[:100] + "..."
    return DatasetInfoResponse(
        dataset_name=store.dataset_name,
        source_note=store.source_note,
        total_jobs=int(len(store.df)),
        genuine_count=int((store.df["fraudulent"] == 0).sum()),
        fraudulent_count=int((store.df["fraudulent"] == 1).sum()),
        missing_values=store.missing_values,
        duplicate_rows=store.duplicates_removed,
        columns=cols,
        last_updated=store.last_updated,
        preview=preview,
    )


@router.get("/dataset/template.csv", tags=["Dataset"])
def download_template_csv() -> StreamingResponse:
    csv_path = DEFAULT_DATASET_CSV if DEFAULT_DATASET_CSV.exists() else SAMPLE_DATASET_CSV
    if not csv_path.exists():
        raise HTTPException(status_code=404, detail="Template dataset not found.")
    sample = pd.read_csv(csv_path).head(25)
    buf = io.StringIO()
    sample.to_csv(buf, index=False)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="jobguard_sample_template.csv"'},
    )


@router.post("/dataset/validate", response_model=DatasetValidationReport, tags=["Dataset"])
async def validate_dataset(file: UploadFile = File(...)) -> DatasetValidationReport:
    content = await file.read()
    report, _ = validate_job_csv(content, file.filename or "upload.csv")
    return report


@router.post("/dataset/upload", response_model=DatasetValidationReport, tags=["Dataset"])
async def upload_dataset(file: UploadFile = File(...)) -> DatasetValidationReport:
    filename = file.filename or "upload.csv"
    content = await file.read()
    report, df = validate_job_csv(content, filename)
    if not report.is_valid or df is None:
        return report

    safe_name = filename.replace("/", "_").replace("\\", "_")
    (UPLOADS_DIR / safe_name).write_bytes(content)
    store.load_uploaded_dataset(filename, df)
    return report


@router.post("/dataset/reset", response_model=HealthResponse, tags=["Dataset"])
def reset_default_dataset() -> HealthResponse:
    store.load_default_dataset()
    return health_check()


@router.post("/scan/job", response_model=JobScanResponse, tags=["Job Scanner"])
def scan_job_endpoint(payload: JobScanRequest) -> JobScanResponse:
    try:
        return store.scan_job(payload, save_to_history=True)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/scan/batch", response_model=BatchScanResponse, tags=["Job Scanner"])
async def scan_batch_endpoint(file: UploadFile = File(...)) -> BatchScanResponse:
    filename = file.filename or "batch_jobs.csv"
    if not filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are supported for batch scanning.")
    content = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {exc}") from exc
    if df.empty:
        raise HTTPException(status_code=400, detail="Uploaded CSV is empty.")
    try:
        return store.scan_batch(df, filename)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/history", response_model=List[JobHistoryItem], tags=["History"])
def list_scan_history(limit: int = 100) -> List[JobHistoryItem]:
    return store.history.list_scans(limit=limit)


@router.get("/history/{scan_id}", response_model=JobHistoryItem, tags=["History"])
def get_scan_history_item(scan_id: int) -> JobHistoryItem:
    item = store.history.get_scan(scan_id)
    if not item:
        raise HTTPException(status_code=404, detail=f"Scan record {scan_id} not found.")
    return item


@router.delete("/history/{scan_id}", tags=["History"])
def delete_scan_history_item(scan_id: int) -> dict:
    ok = store.history.delete_scan(scan_id)
    if not ok:
        raise HTTPException(status_code=404, detail=f"Scan record {scan_id} not found.")
    return {"deleted": True, "id": scan_id}


@router.get("/dashboard/summary", response_model=DashboardSummary, tags=["Dashboard"])
def dashboard_summary() -> DashboardSummary:
    return store.build_dashboard_summary()


@router.get("/analytics/fraud", response_model=FraudAnalyticsResponse, tags=["Analytics"])
def fraud_analytics() -> FraudAnalyticsResponse:
    return store.build_fraud_analytics()


@router.post("/ml/classification/train", response_model=MultiModelEvaluationResponse, tags=["Machine Learning"])
def train_models_endpoint(payload: TrainClassificationRequest) -> MultiModelEvaluationResponse:
    _ensure_loaded()
    try:
        return store.train_models(test_size=payload.test_size, max_features=payload.max_features)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/ml/classification/results", response_model=MultiModelEvaluationResponse, tags=["Machine Learning"])
def get_classification_results() -> MultiModelEvaluationResponse:
    _ensure_loaded()
    if not store.eval_response:
        raise HTTPException(status_code=404, detail="Models have not been trained yet.")
    return store.eval_response


@router.get("/reports/history.csv", tags=["Reports"])
def export_history_csv() -> StreamingResponse:
    scans = store.history.list_scans(limit=500)
    rows = [
        {
            "id": s.id,
            "job_title": s.job_title,
            "company_name": s.company_name,
            "prediction": s.prediction,
            "fraud_probability_pct": s.fraud_probability,
            "risk_score": s.risk_score,
            "risk_category": s.risk_category,
            "indicators": "; ".join(i.title for i in s.risk_indicators),
            "keywords": "; ".join(k.keyword for k in s.suspicious_keywords),
            "model_used": s.model_used,
            "created_at": s.created_at,
        }
        for s in scans
    ]
    df = pd.DataFrame(rows)
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="jobguard_scan_history.csv"'},
    )


@router.get("/reports/ml_evaluation.csv", tags=["Reports"])
def export_ml_eval_csv() -> StreamingResponse:
    if not store.eval_response:
        raise HTTPException(status_code=404, detail="ML evaluation results not available.")
    rows = [
        {
            "model_name": m.model_name,
            "accuracy": m.accuracy,
            "precision": m.precision,
            "recall": m.recall,
            "f1_score": m.f1_score,
            "roc_auc": m.roc_auc,
            "is_best": m.is_best,
        }
        for m in store.eval_response.models
    ]
    df = pd.DataFrame(rows)
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="jobguard_ml_evaluation.csv"'},
    )


@router.get("/reports/{scan_id}", response_model=JobHistoryItem, tags=["Reports"])
def get_job_safety_report(scan_id: int) -> JobHistoryItem:
    item = store.history.get_scan(scan_id)
    if not item:
        raise HTTPException(status_code=404, detail=f"Report for scan {scan_id} not found.")
    return item
