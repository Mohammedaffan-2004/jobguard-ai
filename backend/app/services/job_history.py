"""SQLite persistence service for JobGuard AI scan history."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import List, Optional

from app.core.config import SQLITE_DB_PATH
from app.schemas.job_models import JobHistoryItem, KeywordContribution, RiskIndicator


class JobHistoryStore:
    def __init__(self, db_path: Path = SQLITE_DB_PATH) -> None:
        self.db_path = db_path
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path))
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS job_scans (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    job_title TEXT NOT NULL,
                    company_name TEXT NOT NULL,
                    submitted_description TEXT NOT NULL,
                    prediction TEXT NOT NULL,
                    fraud_probability REAL NOT NULL,
                    risk_score INTEGER NOT NULL,
                    risk_category TEXT NOT NULL,
                    risk_indicators TEXT NOT NULL,
                    suspicious_keywords TEXT NOT NULL,
                    positive_indicators TEXT NOT NULL,
                    recommendations TEXT NOT NULL,
                    model_used TEXT NOT NULL,
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.commit()

    def save_scan(
        self,
        *,
        job_title: str,
        company_name: str,
        submitted_description: str,
        prediction: str,
        fraud_probability: float,
        risk_score: int,
        risk_category: str,
        risk_indicators: List[RiskIndicator],
        suspicious_keywords: List[KeywordContribution],
        positive_indicators: List[str],
        recommendations: List[str],
        model_used: str,
        created_at: str,
    ) -> int:
        with self._connect() as conn:
            cur = conn.execute(
                """
                INSERT INTO job_scans (
                    job_title, company_name, submitted_description, prediction,
                    fraud_probability, risk_score, risk_category,
                    risk_indicators, suspicious_keywords, positive_indicators,
                    recommendations, model_used, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    job_title,
                    company_name or "Not Specified",
                    submitted_description,
                    prediction,
                    fraud_probability,
                    risk_score,
                    risk_category,
                    json.dumps([i.model_dump() for i in risk_indicators]),
                    json.dumps([k.model_dump() for k in suspicious_keywords]),
                    json.dumps(positive_indicators),
                    json.dumps(recommendations),
                    model_used,
                    created_at,
                ),
            )
            conn.commit()
            return int(cur.lastrowid)

    def _row_to_item(self, row: sqlite3.Row) -> JobHistoryItem:
        return JobHistoryItem(
            id=int(row["id"]),
            job_title=str(row["job_title"]),
            company_name=str(row["company_name"]),
            submitted_description=str(row["submitted_description"]),
            prediction=str(row["prediction"]),
            fraud_probability=float(row["fraud_probability"]),
            risk_score=int(row["risk_score"]),
            risk_category=str(row["risk_category"]),
            risk_indicators=[RiskIndicator(**x) for x in json.loads(row["risk_indicators"])],
            suspicious_keywords=[KeywordContribution(**x) for x in json.loads(row["suspicious_keywords"])],
            positive_indicators=list(json.loads(row["positive_indicators"])),
            recommendations=list(json.loads(row["recommendations"])),
            model_used=str(row["model_used"]),
            created_at=str(row["created_at"]),
        )

    def list_scans(self, limit: int = 100) -> List[JobHistoryItem]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM job_scans ORDER BY id DESC LIMIT ?", (limit,)
            ).fetchall()
        return [self._row_to_item(r) for r in rows]

    def get_scan(self, scan_id: int) -> Optional[JobHistoryItem]:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM job_scans WHERE id = ?", (scan_id,)
            ).fetchone()
        return self._row_to_item(row) if row else None

    def delete_scan(self, scan_id: int) -> bool:
        with self._connect() as conn:
            cur = conn.execute("DELETE FROM job_scans WHERE id = ?", (scan_id,))
            conn.commit()
            return cur.rowcount > 0
