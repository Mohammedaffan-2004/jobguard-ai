"""Pydantic v2 request and response schemas for JobGuard AI."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = "ok"
    service: str = "JobGuard AI API"
    version: str = "1.0.0"
    dataset_loaded: bool
    dataset_name: str
    total_jobs: int
    best_model: Optional[str] = None
    models_trained: bool = False


class DatasetValidationReport(BaseModel):
    filename: str
    is_valid: bool
    row_count: int
    column_count: int
    columns: List[str]
    missing_required_columns: List[str]
    missing_values: Dict[str, int]
    total_missing_cells: int
    duplicate_rows: int
    genuine_count: int = 0
    fraudulent_count: int = 0
    warnings: List[str] = Field(default_factory=list)
    errors: List[str] = Field(default_factory=list)
    preview: List[Dict[str, Any]] = Field(default_factory=list)


class DatasetInfoResponse(BaseModel):
    dataset_name: str
    source_note: str
    total_jobs: int
    genuine_count: int
    fraudulent_count: int
    missing_values: Dict[str, int]
    duplicate_rows: int
    columns: List[str]
    last_updated: str
    preview: List[Dict[str, Any]] = Field(default_factory=list)


class RiskIndicator(BaseModel):
    code: str
    title: str
    severity: Literal["high", "medium", "low"]
    explanation: str


class KeywordContribution(BaseModel):
    keyword: str
    weight: float
    impact: Literal["suspicious", "genuine"]


class JobScanRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=250)
    company_name: str = Field(default="", max_length=200)
    company_profile: str = Field(default="", max_length=5000)
    location: str = Field(default="", max_length=200)
    employment_type: str = Field(default="", max_length=100)
    required_experience: str = Field(default="", max_length=100)
    salary_range: str = Field(default="", max_length=150)
    description: str = Field(..., min_length=10, max_length=15000)
    requirements: str = Field(default="", max_length=8000)
    benefits: str = Field(default="", max_length=5000)
    application_instructions: str = Field(default="", max_length=3000)
    contact_info: str = Field(default="", max_length=500)
    has_company_logo: bool = False
    has_questions: bool = False
    telecommuting: bool = False
    has_salary_info: bool = False


class JobScanResponse(BaseModel):
    id: Optional[int] = None
    job_title: str
    company_name: str
    prediction: Literal["Likely Genuine", "Potentially Suspicious", "High Risk"]
    fraud_probability: float
    genuine_probability: float
    risk_score: int
    risk_category: Literal["Low Risk", "Moderate Risk", "High Risk"]
    suspicious_indicators: List[RiskIndicator]
    positive_indicators: List[str]
    important_keywords: List[KeywordContribution]
    recommendations: List[str]
    model_used: str
    disclaimer: str
    created_at: str


class JobHistoryItem(BaseModel):
    id: int
    job_title: str
    company_name: str
    submitted_description: str
    prediction: str
    fraud_probability: float
    risk_score: int
    risk_category: str
    risk_indicators: List[RiskIndicator]
    suspicious_keywords: List[KeywordContribution]
    positive_indicators: List[str]
    recommendations: List[str]
    model_used: str
    created_at: str


class DashboardSummary(BaseModel):
    total_jobs_analysed: int
    genuine_jobs_detected: int
    suspicious_jobs_detected: int
    high_risk_jobs: int
    fraud_detection_rate: float
    genuine_vs_fraudulent: List[Dict[str, Any]]
    weekly_trends: List[Dict[str, Any]]
    risk_distribution: List[Dict[str, Any]]
    common_suspicious_indicators: List[Dict[str, Any]]
    recent_analyses: List[JobHistoryItem]
    dataset_total: int
    models_trained: bool
    best_model: Optional[str] = None


class FraudAnalyticsResponse(BaseModel):
    dataset_distribution: List[Dict[str, Any]]
    scanned_distribution: List[Dict[str, Any]]
    risk_level_distribution: List[Dict[str, Any]]
    analysis_trends: List[Dict[str, Any]]
    frequent_suspicious_phrases: List[Dict[str, Any]]
    company_completeness: List[Dict[str, Any]]
    description_length_stats: List[Dict[str, Any]]
    total_dataset_jobs: int
    total_scanned_jobs: int


class TrainClassificationRequest(BaseModel):
    test_size: float = Field(default=0.2, ge=0.1, le=0.4)
    max_features: int = Field(default=8000, ge=1000, le=20000)


class ModelEvaluationItem(BaseModel):
    model_name: str
    model_key: str
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    roc_auc: float
    confusion_matrix: List[List[int]]
    roc_curve: List[Dict[str, float]] = Field(default_factory=list)
    is_best: bool


class BatchScanItem(BaseModel):
    row_index: int
    title: str
    company_name: str
    prediction: Literal["Likely Genuine", "Potentially Suspicious", "High Risk"]
    fraud_probability: float
    risk_score: int
    risk_category: Literal["Low Risk", "Moderate Risk", "High Risk"]


class BatchScanResponse(BaseModel):
    filename: str
    total_rows: int
    likely_genuine_count: int
    suspicious_count: int
    high_risk_count: int
    model_used: str
    results: List[BatchScanItem]


class MultiModelEvaluationResponse(BaseModel):
    dataset_name: str
    total_samples: int
    train_samples: int
    test_samples: int
    target_classes: List[str]
    best_model: str
    selection_rationale: str
    models: List[ModelEvaluationItem]
    top_fraud_keywords: List[Dict[str, Any]]
    top_genuine_keywords: List[Dict[str, Any]]
    leakage_note: str
    trained_at: str
