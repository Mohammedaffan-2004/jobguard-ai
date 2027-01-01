"""Central data store managing EMSCAD dataset, ML pipeline, SQLite history, and analytics."""

from __future__ import annotations

from collections import Counter
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import pandas as pd

from app.core.config import (
    DEFAULT_DATASET_CSV,
    EVAL_RESULTS_PATH,
    MODEL_PIPELINE_PATH,
    SAMPLE_DATASET_CSV,
)
from app.ml.job_classification import (
    load_eval_response,
    load_pipeline_bundle,
    train_and_evaluate_models,
)
from app.ml.job_explanation import explain_job_keywords
from app.ml.job_preprocessing import clean_text, prepare_job_dataframe
from app.schemas.job_models import (
    BatchScanItem,
    BatchScanResponse,
    DashboardSummary,
    FraudAnalyticsResponse,
    JobScanRequest,
    JobScanResponse,
    MultiModelEvaluationResponse,
)
from app.services.job_history import JobHistoryStore
from app.services.risk_analysis import analyze_rule_based_risk


class JobDataStore:
    def __init__(self) -> None:
        self.dataset_name: str = "None"
        self.source_note: str = "Employment Scam Aegean Dataset (EMSCAD)"
        self.last_updated: str = datetime.now(timezone.utc).isoformat()
        self.df: pd.DataFrame = pd.DataFrame()
        self.missing_values: Dict[str, int] = {}
        self.duplicates_removed: int = 0
        self.pipeline_bundle: Optional[Dict[str, Any]] = None
        self.eval_response: Optional[MultiModelEvaluationResponse] = None
        self.history = JobHistoryStore()

    @property
    def is_loaded(self) -> bool:
        return not self.df.empty

    def load_default_dataset(self) -> bool:
        csv_path = DEFAULT_DATASET_CSV if DEFAULT_DATASET_CSV.exists() else SAMPLE_DATASET_CSV
        if not csv_path.exists():
            return False

        raw = pd.read_csv(csv_path)
        self.missing_values = {str(c): int(v) for c, v in raw.isna().sum().items() if int(v) > 0}
        self.df, self.duplicates_removed = prepare_job_dataframe(raw, deduplicate=True)
        self.dataset_name = (
            "Employment Scam Aegean Dataset (EMSCAD)"
            if csv_path == DEFAULT_DATASET_CSV
            else "Sample Job Postings Dataset"
        )
        self.source_note = f"Loaded from {csv_path.name} ({len(self.df)} deduplicated records)"
        self.last_updated = datetime.now(timezone.utc).isoformat()

        self.pipeline_bundle = load_pipeline_bundle(MODEL_PIPELINE_PATH)
        self.eval_response = load_eval_response(EVAL_RESULTS_PATH)
        if not self.pipeline_bundle or not self.eval_response:
            self.train_models()
        return True

    def load_uploaded_dataset(self, filename: str, raw_df: pd.DataFrame) -> None:
        self.missing_values = {str(c): int(v) for c, v in raw_df.isna().sum().items() if int(v) > 0}
        self.df, self.duplicates_removed = prepare_job_dataframe(raw_df, deduplicate=True)
        self.dataset_name = filename
        self.source_note = f"User uploaded CSV ({filename})"
        self.last_updated = datetime.now(timezone.utc).isoformat()
        try:
            self.train_models()
        except Exception:
            self.pipeline_bundle = None
            self.eval_response = None

    def train_models(
        self, test_size: float = 0.2, max_features: int = 8000
    ) -> MultiModelEvaluationResponse:
        if self.df.empty:
            raise ValueError("No dataset loaded.")
        resp = train_and_evaluate_models(
            self.df,
            dataset_name=self.dataset_name,
            test_size=test_size,
            max_features=max_features,
            pipeline_path=MODEL_PIPELINE_PATH,
            eval_path=EVAL_RESULTS_PATH,
        )
        self.pipeline_bundle = load_pipeline_bundle(MODEL_PIPELINE_PATH)
        self.eval_response = resp
        return resp

    def scan_job(self, req: JobScanRequest, save_to_history: bool = True) -> JobScanResponse:
        if not self.pipeline_bundle:
            raise ValueError("ML models are not trained yet. Train models before scanning jobs.")

        pipeline = self.pipeline_bundle["pipeline"]
        model_name = str(self.pipeline_bundle.get("best_model_name", "ML Classifier"))

        raw_combined = " ".join(
            [req.title, req.company_profile, req.description, req.requirements, req.benefits]
        )
        cleaned = clean_text(raw_combined)
        has_salary = 1 if (req.has_salary_info or bool(req.salary_range.strip())) else 0

        input_df = pd.DataFrame(
            [
                {
                    "combined_text": cleaned,
                    "telecommuting": int(req.telecommuting),
                    "has_company_logo": int(req.has_company_logo),
                    "has_questions": int(req.has_questions),
                    "has_salary_info": has_salary,
                    "text_length": float(len(cleaned)),
                }
            ]
        )

        probs = pipeline.predict_proba(input_df)[0]
        genuine_prob = round(float(probs[0]) * 100.0, 2)
        fraud_prob = round(float(probs[1]) * 100.0, 2)

        risk_score, risk_category, indicators, positives, recommendations = analyze_rule_based_risk(req)
        keywords = explain_job_keywords(cleaned, self.pipeline_bundle, top_k=8)

        # Determine prediction tier from calibrated ML probability + high-severity rule signals
        if fraud_prob >= 65.0 or (fraud_prob >= 45.0 and risk_score >= 55):
            prediction = "High Risk"
        elif fraud_prob >= 30.0 or risk_score >= 35:
            prediction = "Potentially Suspicious"
        else:
            prediction = "Likely Genuine"

        created_at = datetime.now(timezone.utc).isoformat()
        scan_id: Optional[int] = None
        if save_to_history:
            scan_id = self.history.save_scan(
                job_title=req.title,
                company_name=req.company_name or "Not Specified",
                submitted_description=req.description[:1500],
                prediction=prediction,
                fraud_probability=fraud_prob,
                risk_score=risk_score,
                risk_category=risk_category,
                risk_indicators=indicators,
                suspicious_keywords=keywords,
                positive_indicators=positives,
                recommendations=recommendations,
                model_used=model_name,
                created_at=created_at,
            )

        return JobScanResponse(
            id=scan_id,
            job_title=req.title,
            company_name=req.company_name or "Not Specified",
            prediction=prediction,
            fraud_probability=fraud_prob,
            genuine_probability=genuine_prob,
            risk_score=risk_score,
            risk_category=risk_category,
            suspicious_indicators=indicators,
            positive_indicators=positives,
            important_keywords=keywords,
            recommendations=recommendations,
            model_used=model_name,
            disclaimer=(
                "AI Advisory Notice: ML probability and rule-based risk indicators assist verification "
                "and do not definitively prove a company or posting is fraudulent."
            ),
            created_at=created_at,
        )

    def scan_batch(self, raw_df: pd.DataFrame, filename: str) -> BatchScanResponse:
        if not self.pipeline_bundle:
            raise ValueError("ML models are not trained yet.")
        cols_lower = {c.lower().strip(): c for c in raw_df.columns}
        if "title" not in cols_lower or "description" not in cols_lower:
            raise ValueError("CSV must contain at least 'title' and 'description' columns.")

        df = raw_df.rename(columns={v: k for k, v in cols_lower.items()}).head(200)
        pipeline = self.pipeline_bundle["pipeline"]
        model_name = str(self.pipeline_bundle.get("best_model_name", "ML Classifier"))

        results: List[BatchScanItem] = []
        gen_c = susp_c = high_c = 0
        for idx, (_, row) in enumerate(df.iterrows()):
            title = str(row.get("title", "") or "Untitled Role")[:200]
            desc = str(row.get("description", "") or "")
            if len(title.strip()) < 2 or len(desc.strip()) < 10:
                continue
            company = str(row.get("company_name", "") or "")
            salary = str(row.get("salary_range", "") or "")
            req = JobScanRequest(
                title=title,
                company_name=company,
                company_profile=str(row.get("company_profile", "") or ""),
                salary_range=salary,
                description=desc[:15000],
                requirements=str(row.get("requirements", "") or ""),
                benefits=str(row.get("benefits", "") or ""),
                contact_info=str(row.get("contact_info", "") or ""),
                has_company_logo=bool(int(row.get("has_company_logo", 0) or 0)),
                has_questions=bool(int(row.get("has_questions", 0) or 0)),
                telecommuting=bool(int(row.get("telecommuting", 0) or 0)),
                has_salary_info=bool(salary.strip()),
            )
            raw_combined = " ".join([req.title, req.company_profile, req.description, req.requirements, req.benefits])
            cleaned = clean_text(raw_combined)
            input_df = pd.DataFrame(
                [
                    {
                        "combined_text": cleaned,
                        "telecommuting": int(req.telecommuting),
                        "has_company_logo": int(req.has_company_logo),
                        "has_questions": int(req.has_questions),
                        "has_salary_info": 1 if req.has_salary_info else 0,
                        "text_length": float(len(cleaned)),
                    }
                ]
            )
            fraud_prob = round(float(pipeline.predict_proba(input_df)[0][1]) * 100.0, 2)
            risk_score, risk_category, _, _, _ = analyze_rule_based_risk(req)
            if fraud_prob >= 65.0 or (fraud_prob >= 45.0 and risk_score >= 55):
                pred = "High Risk"
                high_c += 1
            elif fraud_prob >= 30.0 or risk_score >= 35:
                pred = "Potentially Suspicious"
                susp_c += 1
            else:
                pred = "Likely Genuine"
                gen_c += 1
            results.append(
                BatchScanItem(
                    row_index=idx + 1,
                    title=title,
                    company_name=company or "Not Specified",
                    prediction=pred,
                    fraud_probability=fraud_prob,
                    risk_score=risk_score,
                    risk_category=risk_category,
                )
            )
        if not results:
            raise ValueError("No valid rows with title (>=2 chars) and description (>=10 chars) found.")
        return BatchScanResponse(
            filename=filename,
            total_rows=len(results),
            likely_genuine_count=gen_c,
            suspicious_count=susp_c,
            high_risk_count=high_c,
            model_used=model_name,
            results=results,
        )

    def build_dashboard_summary(self) -> DashboardSummary:
        scans = self.history.list_scans(limit=500)
        total_scans = len(scans)
        genuine = sum(1 for s in scans if s.prediction == "Likely Genuine")
        suspicious = sum(1 for s in scans if s.prediction == "Potentially Suspicious")
        high_risk = sum(1 for s in scans if s.prediction == "High Risk")
        flagged = suspicious + high_risk
        fraud_rate = round((flagged / total_scans) * 100.0, 1) if total_scans > 0 else 0.0

        # If no user scans yet, show dataset breakdown in distribution chart while keeping scan KPIs at 0
        if total_scans > 0:
            gen_vs_fraud = [
                {"category": "Likely Genuine", "count": genuine},
                {"category": "Potentially Suspicious", "count": suspicious},
                {"category": "High Risk", "count": high_risk},
            ]
        elif self.is_loaded:
            gen_vs_fraud = [
                {"category": "Genuine (Dataset)", "count": int((self.df["fraudulent"] == 0).sum())},
                {"category": "Fraudulent (Dataset)", "count": int((self.df["fraudulent"] == 1).sum())},
            ]
        else:
            gen_vs_fraud = []

        # Weekly / daily trend from stored scan timestamps
        day_map: Dict[str, Dict[str, int]] = {}
        for s in reversed(scans):
            day = s.created_at[:10]
            if day not in day_map:
                day_map[day] = {"total": 0, "suspicious": 0, "genuine": 0}
            day_map[day]["total"] += 1
            if s.prediction == "Likely Genuine":
                day_map[day]["genuine"] += 1
            else:
                day_map[day]["suspicious"] += 1
        weekly_trends = [{"date": d, **v} for d, v in list(day_map.items())[-14:]]

        risk_counts = Counter(s.risk_category for s in scans)
        risk_dist = [
            {"level": lvl, "count": risk_counts.get(lvl, 0)}
            for lvl in ["Low Risk", "Moderate Risk", "High Risk"]
        ]

        ind_counts: Counter[str] = Counter()
        for s in scans:
            for ind in s.risk_indicators:
                ind_counts[ind.title] += 1
        common_indicators = [
            {"indicator": k, "count": v} for k, v in ind_counts.most_common(6)
        ]

        return DashboardSummary(
            total_jobs_analysed=total_scans,
            genuine_jobs_detected=genuine,
            suspicious_jobs_detected=suspicious,
            high_risk_jobs=high_risk,
            fraud_detection_rate=fraud_rate,
            genuine_vs_fraudulent=gen_vs_fraud,
            weekly_trends=weekly_trends,
            risk_distribution=risk_dist,
            common_suspicious_indicators=common_indicators,
            recent_analyses=scans[:6],
            dataset_total=int(len(self.df)) if self.is_loaded else 0,
            models_trained=self.eval_response is not None,
            best_model=self.eval_response.best_model if self.eval_response else None,
        )

    def build_fraud_analytics(self) -> FraudAnalyticsResponse:
        scans = self.history.list_scans(limit=500)
        ds_dist = []
        completeness = []
        desc_stats = []

        if self.is_loaded:
            df = self.df
            gen_df = df[df["fraudulent"] == 0]
            frd_df = df[df["fraudulent"] == 1]
            ds_dist = [
                {"category": "Genuine Jobs", "count": int(len(gen_df))},
                {"category": "Fraudulent Jobs", "count": int(len(frd_df))},
            ]
            for col, label in [
                ("has_company_logo", "Has Company Logo"),
                ("has_questions", "Has Screening Questions"),
                ("has_salary_info", "Salary Disclosed"),
                ("telecommuting", "Remote / Telecommuting"),
            ]:
                g_pct = round(float(gen_df[col].mean() * 100.0), 1) if len(gen_df) else 0.0
                f_pct = round(float(frd_df[col].mean() * 100.0), 1) if len(frd_df) else 0.0
                completeness.append(
                    {"metric": label, "genuine_pct": g_pct, "fraudulent_pct": f_pct}
                )
            desc_stats = [
                {
                    "category": "Genuine",
                    "avg_length": round(float(gen_df["text_length"].mean()), 0) if len(gen_df) else 0,
                    "median_length": round(float(gen_df["text_length"].median()), 0) if len(gen_df) else 0,
                },
                {
                    "category": "Fraudulent",
                    "avg_length": round(float(frd_df["text_length"].mean()), 0) if len(frd_df) else 0,
                    "median_length": round(float(frd_df["text_length"].median()), 0) if len(frd_df) else 0,
                },
            ]

        scanned_dist = [
            {"category": cat, "count": sum(1 for s in scans if s.prediction == cat)}
            for cat in ["Likely Genuine", "Potentially Suspicious", "High Risk"]
        ]
        risk_dist = [
            {"level": lvl, "count": sum(1 for s in scans if s.risk_category == lvl)}
            for lvl in ["Low Risk", "Moderate Risk", "High Risk"]
        ]

        day_map: Dict[str, Dict[str, int]] = {}
        phrase_counts: Counter[str] = Counter()
        for s in reversed(scans):
            day = s.created_at[:10]
            if day not in day_map:
                day_map[day] = {"total": 0, "suspicious": 0}
            day_map[day]["total"] += 1
            if s.prediction != "Likely Genuine":
                day_map[day]["suspicious"] += 1
                for kw in s.suspicious_keywords:
                    if kw.impact == "suspicious":
                        phrase_counts[kw.keyword] += 1

        trends = [{"date": d, **v} for d, v in list(day_map.items())[-14:]]
        if phrase_counts:
            phrases = [{"phrase": k, "count": v} for k, v in phrase_counts.most_common(10)]
        elif self.eval_response:
            phrases = [
                {"phrase": k["keyword"], "count": round(float(k["weight"]) * 10, 1)}
                for k in self.eval_response.top_fraud_keywords[:10]
            ]
        else:
            phrases = []

        return FraudAnalyticsResponse(
            dataset_distribution=ds_dist,
            scanned_distribution=scanned_dist,
            risk_level_distribution=risk_dist,
            analysis_trends=trends,
            frequent_suspicious_phrases=phrases,
            company_completeness=completeness,
            description_length_stats=desc_stats,
            total_dataset_jobs=int(len(self.df)) if self.is_loaded else 0,
            total_scanned_jobs=len(scans),
        )


store = JobDataStore()
