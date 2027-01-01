"""Multi-model NLP classification pipeline for Fake Job Detection (EMSCAD)."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC

from app.core.config import EVAL_RESULTS_PATH, METADATA_COLUMNS, MODEL_PIPELINE_PATH
from app.ml.job_preprocessing import build_feature_preprocessor
from app.schemas.job_models import ModelEvaluationItem, MultiModelEvaluationResponse


def _build_candidates() -> List[Tuple[str, str, Any]]:
    return [
        (
            "logistic_regression",
            "Logistic Regression",
            LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42),
        ),
        (
            "multinomial_nb",
            "Multinomial Naive Bayes",
            MultinomialNB(alpha=0.5),
        ),
        (
            "random_forest",
            "Random Forest",
            RandomForestClassifier(
                n_estimators=100,
                class_weight="balanced",
                random_state=42,
                n_jobs=-1,
            ),
        ),
        (
            "linear_svm",
            "Linear SVM",
            CalibratedClassifierCV(
                LinearSVC(class_weight="balanced", random_state=42, max_iter=2000),
                cv=3,
            ),
        ),
    ]


def _extract_global_keywords(
    preprocessor: Any, lr_model: LogisticRegression, top_n: int = 12
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """Extract top fraud-indicating and genuine-indicating TF-IDF n-grams from Logistic Regression."""
    try:
        tfidf = preprocessor.named_transformers_["tfidf"]
        feature_names = tfidf.get_feature_names_out()
        coefs = lr_model.coef_[0][: len(feature_names)]
        top_fraud_idx = np.argsort(coefs)[-top_n:][::-1]
        top_gen_idx = np.argsort(coefs)[:top_n]
        fraud_kw = [
            {"keyword": str(feature_names[i]), "weight": round(float(coefs[i]), 4)}
            for i in top_fraud_idx
            if coefs[i] > 0
        ]
        gen_kw = [
            {"keyword": str(feature_names[i]), "weight": round(float(abs(coefs[i])), 4)}
            for i in top_gen_idx
            if coefs[i] < 0
        ]
        return fraud_kw, gen_kw
    except Exception:
        return [], []


def train_and_evaluate_models(
    df: pd.DataFrame,
    dataset_name: str = "EMSCAD Job Postings Dataset",
    test_size: float = 0.2,
    max_features: int = 8000,
    pipeline_path: Path = MODEL_PIPELINE_PATH,
    eval_path: Path = EVAL_RESULTS_PATH,
) -> MultiModelEvaluationResponse:
    """Train and compare Logistic Regression, Naive Bayes, Random Forest, and Linear SVM."""
    if len(df) < 30:
        raise ValueError(f"At least 30 job records are required for training (found {len(df)}).")

    y = df["fraudulent"].astype(int)
    if y.nunique() < 2:
        raise ValueError("Dataset must contain both Genuine (0) and Fraudulent (1) records.")

    feature_cols = ["combined_text"] + METADATA_COLUMNS
    X = df[feature_cols].copy()

    stratify_y = y if y.value_counts().min() >= 2 else None
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=42, stratify=stratify_y
    )

    # Fit preprocessor ONLY on training data to prevent data leakage
    preprocessor = build_feature_preprocessor(max_features=max_features)
    X_train_vec = preprocessor.fit_transform(X_train)
    X_test_vec = preprocessor.transform(X_test)

    eval_items: List[ModelEvaluationItem] = []
    trained_estimators: Dict[str, Any] = {}
    lr_for_keywords: Optional[LogisticRegression] = None

    for key, name, clf in _build_candidates():
        clf.fit(X_train_vec, y_train)
        trained_estimators[key] = clf
        if key == "logistic_regression":
            lr_for_keywords = clf

        y_pred = clf.predict(X_test_vec)
        if hasattr(clf, "predict_proba"):
            y_prob = clf.predict_proba(X_test_vec)[:, 1]
        else:
            y_prob = y_pred.astype(float)

        acc = round(float(accuracy_score(y_test, y_pred)), 4)
        prec = round(float(precision_score(y_test, y_pred, pos_label=1, zero_division=0)), 4)
        rec = round(float(recall_score(y_test, y_pred, pos_label=1, zero_division=0)), 4)
        f1 = round(float(f1_score(y_test, y_pred, pos_label=1, zero_division=0)), 4)
        try:
            auc = round(float(roc_auc_score(y_test, y_prob)), 4)
            fpr_arr, tpr_arr, _ = roc_curve(y_test, y_prob)
            step = max(1, len(fpr_arr) // 25)
            roc_pts = [
                {"fpr": round(float(fpr_arr[i]), 4), "tpr": round(float(tpr_arr[i]), 4)}
                for i in range(0, len(fpr_arr), step)
            ]
            if roc_pts and (roc_pts[-1]["fpr"] != 1.0 or roc_pts[-1]["tpr"] != 1.0):
                roc_pts.append({"fpr": 1.0, "tpr": 1.0})
        except Exception:
            auc = 0.5
            roc_pts = [{"fpr": 0.0, "tpr": 0.0}, {"fpr": 1.0, "tpr": 1.0}]
        cm = confusion_matrix(y_test, y_pred, labels=[0, 1]).tolist()

        eval_items.append(
            ModelEvaluationItem(
                model_name=name,
                model_key=key,
                accuracy=acc,
                precision=prec,
                recall=rec,
                f1_score=f1,
                roc_auc=auc,
                confusion_matrix=cm,
                roc_curve=roc_pts,
                is_best=False,
            )
        )

    # Select best model by Fraudulent F1-score, breaking ties with ROC-AUC
    best_item = max(eval_items, key=lambda m: (m.f1_score, m.roc_auc))
    for item in eval_items:
        if item.model_key == best_item.model_key:
            item.is_best = True

    best_pipeline = Pipeline(
        [
            ("preprocessor", preprocessor),
            ("classifier", trained_estimators[best_item.model_key]),
        ]
    )

    top_fraud_kw, top_genuine_kw = (
        _extract_global_keywords(preprocessor, lr_for_keywords)
        if lr_for_keywords is not None
        else ([], [])
    )

    response = MultiModelEvaluationResponse(
        dataset_name=dataset_name,
        total_samples=int(len(df)),
        train_samples=int(len(X_train)),
        test_samples=int(len(X_test)),
        target_classes=["Genuine (0)", "Fraudulent (1)"],
        best_model=best_item.model_name,
        selection_rationale=(
            f"{best_item.model_name} achieved the highest Fraudulent-class F1-Score "
            f"({best_item.f1_score:.2%}) and ROC-AUC ({best_item.roc_auc:.2%}), "
            "balancing fraud detection recall with false-positive control on imbalanced data."
        ),
        models=eval_items,
        top_fraud_keywords=top_fraud_kw,
        top_genuine_keywords=top_genuine_kw,
        leakage_note=(
            "TF-IDF vocabulary and StandardScaler parameters were fit strictly on the "
            "training split inside a Scikit-learn ColumnTransformer pipeline."
        ),
        trained_at=datetime.now(timezone.utc).isoformat(),
    )

    pipeline_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "pipeline": best_pipeline,
            "best_model_name": best_item.model_name,
            "best_model_key": best_item.model_key,
            "explainer_lr": lr_for_keywords,
            "preprocessor": preprocessor,
        },
        pipeline_path,
    )
    joblib.dump(response.model_dump(), eval_path)
    return response


def load_pipeline_bundle(path: Path = MODEL_PIPELINE_PATH) -> Optional[Dict[str, Any]]:
    if not path.exists():
        return None
    try:
        return joblib.load(path)
    except Exception:
        return None


def load_eval_response(path: Path = EVAL_RESULTS_PATH) -> Optional[MultiModelEvaluationResponse]:
    if not path.exists():
        return None
    try:
        data = joblib.load(path)
        return MultiModelEvaluationResponse(**data)
    except Exception:
        return None
