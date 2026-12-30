"""CSV validation and normalization for employment scam (EMSCAD) job datasets."""

from __future__ import annotations

import io
from typing import Any, Dict, List, Tuple

import numpy as np
import pandas as pd

from app.core.config import REQUIRED_JOB_COLUMNS
from app.ml.job_preprocessing import prepare_job_dataframe
from app.schemas.job_models import DatasetValidationReport


def normalize_job_columns(df: pd.DataFrame) -> pd.DataFrame:
    aliases = {
        "job_title": "title",
        "job_description": "description",
        "company": "company_profile",
        "is_fake": "fraudulent",
        "label": "fraudulent",
        "target": "fraudulent",
        "salary": "salary_range",
    }
    rename_map = {}
    for col in df.columns:
        clean = str(col).strip().lower().replace(" ", "_").replace("-", "_")
        rename_map[col] = aliases.get(clean, clean)
    return df.rename(columns=rename_map)


def _safe_preview(df: pd.DataFrame, limit: int = 10) -> List[Dict[str, Any]]:
    preview_df = df.head(limit).copy()
    records: List[Dict[str, Any]] = []
    for _, row in preview_df.iterrows():
        rec: Dict[str, Any] = {}
        for col in preview_df.columns:
            val = row[col]
            if pd.isna(val):
                rec[col] = None
            elif isinstance(val, (np.integer,)):
                rec[col] = int(val)
            elif isinstance(val, (np.floating,)):
                rec[col] = round(float(val), 2)
            else:
                s = str(val)
                rec[col] = (s[:120] + "...") if len(s) > 120 else s
        records.append(rec)
    return records


def validate_job_csv(
    content: bytes, filename: str
) -> Tuple[DatasetValidationReport, pd.DataFrame | None]:
    if not filename.lower().endswith(".csv"):
        return (
            DatasetValidationReport(
                filename=filename,
                is_valid=False,
                row_count=0,
                column_count=0,
                columns=[],
                missing_required_columns=REQUIRED_JOB_COLUMNS,
                missing_values={},
                total_missing_cells=0,
                duplicate_rows=0,
                errors=["Only CSV files (.csv) are supported."],
            ),
            None,
        )

    if not content or len(content.strip()) == 0:
        return (
            DatasetValidationReport(
                filename=filename,
                is_valid=False,
                row_count=0,
                column_count=0,
                columns=[],
                missing_required_columns=REQUIRED_JOB_COLUMNS,
                missing_values={},
                total_missing_cells=0,
                duplicate_rows=0,
                errors=["The uploaded CSV file is empty."],
            ),
            None,
        )

    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception as exc:
        return (
            DatasetValidationReport(
                filename=filename,
                is_valid=False,
                row_count=0,
                column_count=0,
                columns=[],
                missing_required_columns=REQUIRED_JOB_COLUMNS,
                missing_values={},
                total_missing_cells=0,
                duplicate_rows=0,
                errors=[f"Failed to parse CSV: {exc}"],
            ),
            None,
        )

    if df.empty:
        return (
            DatasetValidationReport(
                filename=filename,
                is_valid=False,
                row_count=0,
                column_count=len(df.columns),
                columns=[str(c) for c in df.columns],
                missing_required_columns=REQUIRED_JOB_COLUMNS,
                missing_values={},
                total_missing_cells=0,
                duplicate_rows=0,
                errors=["The CSV file contains no data rows."],
            ),
            None,
        )

    df = normalize_job_columns(df)
    columns = [str(c) for c in df.columns]
    missing_req = [c for c in REQUIRED_JOB_COLUMNS if c not in columns]

    missing_values = {str(col): int(cnt) for col, cnt in df.isna().sum().items() if int(cnt) > 0}
    total_missing = int(sum(missing_values.values()))
    duplicate_rows = int(df.duplicated().sum())

    warnings: List[str] = []
    errors: List[str] = []

    if missing_req:
        errors.append(f"Missing required columns: {', '.join(missing_req)}")

    if total_missing > 0:
        warnings.append(f"Detected {total_missing} missing cells; text fields will be safely imputed.")
    if duplicate_rows > 0:
        warnings.append(f"Detected {duplicate_rows} duplicate rows; duplicates will be removed before training.")

    if errors:
        return (
            DatasetValidationReport(
                filename=filename,
                is_valid=False,
                row_count=int(len(df)),
                column_count=len(columns),
                columns=columns,
                missing_required_columns=missing_req,
                missing_values=missing_values,
                total_missing_cells=total_missing,
                duplicate_rows=duplicate_rows,
                warnings=warnings,
                errors=errors,
                preview=_safe_preview(df),
            ),
            None,
        )

    cleaned_df, _ = prepare_job_dataframe(df, deduplicate=False)
    genuine_count = int((cleaned_df["fraudulent"] == 0).sum())
    fraudulent_count = int((cleaned_df["fraudulent"] == 1).sum())

    if fraudulent_count == 0 or genuine_count == 0:
        errors.append("Dataset must include both Genuine (0) and Fraudulent (1) job postings.")

    return (
        DatasetValidationReport(
            filename=filename,
            is_valid=len(errors) == 0,
            row_count=int(len(df)),
            column_count=len(columns),
            columns=columns,
            missing_required_columns=missing_req,
            missing_values=missing_values,
            total_missing_cells=total_missing,
            duplicate_rows=duplicate_rows,
            genuine_count=genuine_count,
            fraudulent_count=fraudulent_count,
            warnings=warnings,
            errors=errors,
            preview=_safe_preview(df),
        ),
        cleaned_df if len(errors) == 0 else None,
    )
