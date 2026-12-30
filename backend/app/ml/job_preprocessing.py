"""NLP text cleaning, missing-value handling, and feature engineering for job postings."""

from __future__ import annotations

import html
import re
from typing import Tuple

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import StandardScaler

from app.core.config import METADATA_COLUMNS, TEXT_COLUMNS

_HTML_TAG_RE = re.compile(r"<[^>]+>")
_URL_RE = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)
_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_NON_ALPHA_RE = re.compile(r"[^a-z0-9\s]")
_MULTI_SPACE_RE = re.compile(r"\s+")


def clean_text(text: object) -> str:
    """Normalize job posting text: unescape HTML, strip tags, normalize URLs/emails, lowercase."""
    if text is None or (isinstance(text, float) and np.isnan(text)):
        return ""
    s = html.unescape(str(text))
    s = _HTML_TAG_RE.sub(" ", s)
    s = _URL_RE.sub(" url_token ", s)
    s = _EMAIL_RE.sub(" email_token ", s)
    s = s.lower()
    s = _NON_ALPHA_RE.sub(" ", s)
    s = _MULTI_SPACE_RE.sub(" ", s).strip()
    return s


def _to_binary_series(series: pd.Series) -> pd.Series:
    return (
        series.fillna(0)
        .astype(str)
        .str.strip()
        .str.lower()
        .isin(["1", "true", "yes", "t", "y", "1.0"])
        .astype(int)
    )


def prepare_job_dataframe(raw_df: pd.DataFrame, deduplicate: bool = True) -> Tuple[pd.DataFrame, int]:
    """Clean and engineer text + metadata features from an EMSCAD-compatible DataFrame.

    Returns (cleaned_df, duplicates_removed).
    """
    df = raw_df.copy()

    for col in TEXT_COLUMNS:
        if col not in df.columns:
            df[col] = ""
        df[col] = df[col].fillna("").astype(str)

    if "salary_range" not in df.columns:
        df["salary_range"] = ""
    df["salary_range"] = df["salary_range"].fillna("").astype(str)

    for bin_col in ("telecommuting", "has_company_logo", "has_questions"):
        if bin_col not in df.columns:
            df[bin_col] = 0
        else:
            df[bin_col] = _to_binary_series(df[bin_col])

    df["has_salary_info"] = (df["salary_range"].str.strip() != "").astype(int)

    duplicates_removed = 0
    if deduplicate and len(df) > 1:
        before = len(df)
        df = df.drop_duplicates(subset=["title", "company_profile", "description"], keep="first").reset_index(drop=True)
        duplicates_removed = before - len(df)

    # Combine key text fields for NLP vectorization
    raw_combined = (
        df["title"]
        + " "
        + df["company_profile"]
        + " "
        + df["description"]
        + " "
        + df["requirements"]
        + " "
        + df["benefits"]
    )
    df["combined_text"] = raw_combined.apply(clean_text)
    df["text_length"] = df["combined_text"].str.len().astype(float)

    if "fraudulent" in df.columns:
        df["fraudulent"] = _to_binary_series(df["fraudulent"])

    return df, duplicates_removed


def build_feature_preprocessor(max_features: int = 8000) -> ColumnTransformer:
    """Create leakage-free ColumnTransformer combining TF-IDF (unigrams+bigrams) and metadata."""
    return ColumnTransformer(
        transformers=[
            (
                "tfidf",
                TfidfVectorizer(
                    ngram_range=(1, 2),
                    max_features=max_features,
                    stop_words="english",
                    sublinear_tf=True,
                    min_df=2,
                ),
                "combined_text",
            ),
            (
                "meta",
                StandardScaler(with_mean=False),
                METADATA_COLUMNS,
            ),
        ],
        remainder="drop",
    )
