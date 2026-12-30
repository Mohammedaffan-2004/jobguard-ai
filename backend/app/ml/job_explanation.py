"""Keyword-level explainability for scanned job postings using TF-IDF & linear weights."""

from __future__ import annotations

from typing import Any, Dict, List, Optional

import numpy as np

from app.schemas.job_models import KeywordContribution


def explain_job_keywords(
    cleaned_text: str,
    pipeline_bundle: Optional[Dict[str, Any]],
    top_k: int = 8,
) -> List[KeywordContribution]:
    """Identify influential TF-IDF terms present in the submitted job posting."""
    if not cleaned_text or not pipeline_bundle:
        return []

    preprocessor = pipeline_bundle.get("preprocessor")
    lr_model = pipeline_bundle.get("explainer_lr")
    if preprocessor is None or lr_model is None:
        return []

    try:
        tfidf = preprocessor.named_transformers_["tfidf"]
        feature_names = tfidf.get_feature_names_out()
        vec = tfidf.transform([cleaned_text])
        coefs = lr_model.coef_[0][: len(feature_names)]

        nonzero_indices = vec.nonzero()[1]
        if len(nonzero_indices) == 0:
            return []

        contributions = []
        for idx in nonzero_indices:
            score = float(vec[0, idx] * coefs[idx])
            if abs(score) < 1e-4:
                continue
            contributions.append((str(feature_names[idx]), score))

        # Sort by absolute contribution magnitude, prioritizing suspicious terms
        contributions.sort(key=lambda x: abs(x[1]), reverse=True)
        selected = contributions[:top_k]

        return [
            KeywordContribution(
                keyword=kw,
                weight=round(float(abs(w)), 4),
                impact="suspicious" if w > 0 else "genuine",
            )
            for kw, w in selected
        ]
    except Exception:
        return []
