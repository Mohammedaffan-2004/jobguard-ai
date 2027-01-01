"""Backend API, ML pipeline, risk analysis, and SQLite history tests for JobGuard AI."""

from __future__ import annotations

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.ml.job_preprocessing import clean_text, prepare_job_dataframe
from app.schemas.job_models import JobScanRequest
from app.services.data_store import store
from app.services.risk_analysis import analyze_rule_based_risk


@pytest.fixture(scope="module")
def client():
    # Use a fast synthetic EMSCAD-structured dataset if full dataset is not loaded yet
    if not store.is_loaded:
        rows = []
        for i in range(40):
            is_fake = 1 if i < 12 else 0
            rows.append(
                {
                    "title": f"Urgent Work From Home Earn $2000 Weekly {i}" if is_fake else f"Senior Software Engineer {i}",
                    "company_profile": "" if is_fake else "Established enterprise software company building cloud analytics.",
                    "description": (
                        "Immediate start, no interview required, pay registration fee via wire transfer to gmail.com"
                        if is_fake
                        else "Design and build scalable Python REST APIs, write unit tests, collaborate with product teams."
                    ),
                    "requirements": "No experience needed" if is_fake else "BS in Computer Science, 3+ years Python",
                    "benefits": "Guaranteed cash daily" if is_fake else "Health insurance, 401k, paid time off",
                    "salary_range": "$2000/week" if is_fake else "$95000-$120000",
                    "telecommuting": 1 if is_fake else 0,
                    "has_company_logo": 0 if is_fake else 1,
                    "has_questions": 0 if is_fake else 1,
                    "fraudulent": is_fake,
                }
            )
        df = pd.DataFrame(rows)
        store.load_uploaded_dataset("pytest_emscad_fixture.csv", df)

    with TestClient(app) as c:
        yield c


def test_nlp_preprocessing_and_risk_analysis():
    cleaned = clean_text("<p>Apply at https://scam.example.com or hr@gmail.com NOW!</p>")
    assert "url token" in cleaned
    assert "email token" in cleaned
    assert "<p>" not in cleaned

    req = JobScanRequest(
        title="Data Entry Work From Home",
        description="Urgent hiring! Pay a registration fee of $50 and send bank account details to hr@gmail.com.",
        has_company_logo=False,
    )
    score, cat, indicators, _, _ = analyze_rule_based_risk(req)
    assert score >= 55
    assert cat == "High Risk"
    codes = {i.code for i in indicators}
    assert "UPFRONT_FEE" in codes
    assert "SENSITIVE_DATA" in codes
    assert "PERSONAL_CONTACT" in codes


def test_health_and_dashboard(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["dataset_loaded"] is True
    assert data["models_trained"] is True

    dash = client.get("/api/dashboard/summary")
    assert dash.status_code == 200
    assert "total_jobs_analysed" in dash.json()
    assert "fraud_detection_rate" in dash.json()


def test_ml_models_comparison(client: TestClient):
    res = client.get("/api/ml/classification/results")
    assert res.status_code == 200
    data = res.json()
    names = {m["model_name"] for m in data["models"]}
    assert {
        "Logistic Regression",
        "Multinomial Naive Bayes",
        "Random Forest",
        "Linear SVM",
    }.issubset(names)
    assert any(m["is_best"] for m in data["models"])
    assert all(len(m["roc_curve"]) >= 2 for m in data["models"])

    # Batch CSV scanning test
    csv_bytes = (
        b"title,company_name,description\n"
        b"Backend Engineer,CloudScale,Design scalable Python REST APIs and write unit tests.\n"
        b"Urgent Data Entry,,Pay registration fee via wire transfer and email hr@gmail.com now!\n"
    )
    batch_res = client.post(
        "/api/scan/batch",
        files={"file": ("jobs.csv", csv_bytes, "text/csv")},
    )
    assert batch_res.status_code == 200
    assert batch_res.json()["total_rows"] == 2


def test_csv_validation_invalid_file(client: TestClient):
    res = client.post(
        "/api/dataset/validate",
        files={"file": ("bad.txt", b"hello world", "text/plain")},
    )
    assert res.status_code == 200
    assert res.json()["is_valid"] is False


def test_job_scan_sqlite_history_and_reports(client: TestClient):
    # Invalid short input -> 422
    bad = client.post("/api/scan/job", json={"title": "A", "description": "short"})
    assert bad.status_code == 422

    # Valid suspicious job scan
    payload = {
        "title": "Urgent Remote Data Entry",
        "company_name": "",
        "company_profile": "",
        "description": "Urgent hiring! No interview required. Pay registration fee and send bank account details to fast@gmail.com.",
        "requirements": "None",
        "has_company_logo": False,
        "has_questions": False,
        "telecommuting": True,
        "has_salary_info": False,
    }
    scan_res = client.post("/api/scan/job", json=payload)
    assert scan_res.status_code == 200
    scan_data = scan_res.json()
    scan_id = scan_data["id"]
    assert scan_id is not None
    assert scan_data["prediction"] in {"Likely Genuine", "Potentially Suspicious", "High Risk"}
    assert scan_data["risk_score"] >= 55

    # Verify SQLite history retrieval & report endpoint
    hist = client.get("/api/history")
    assert hist.status_code == 200
    assert any(item["id"] == scan_id for item in hist.json())

    rep = client.get(f"/api/reports/{scan_id}")
    assert rep.status_code == 200
    assert rep.json()["job_title"] == "Urgent Remote Data Entry"

    # Cleanup test record
    del_res = client.delete(f"/api/history/{scan_id}")
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True
