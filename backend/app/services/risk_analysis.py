"""Rule-based risk indicator analysis (kept distinct from calibrated ML probability)."""

from __future__ import annotations

import re
from typing import List, Tuple

from app.schemas.job_models import JobScanRequest, RiskIndicator

_FEE_RE = re.compile(
    r"\b(registration fee|security deposit|processing fee|upfront payment|training fee|pay to apply|wire transfer|western union|crypto payment|gift card)\b",
    re.IGNORECASE,
)
_URGENCY_RE = re.compile(
    r"\b(urgent hiring|immediate start|limited slots|apply within 24 hours|no interview|instant offer|guaranteed job|act now|hiring today)\b",
    re.IGNORECASE,
)
_SENSITIVE_INFO_RE = re.compile(
    r"\b(bank account|credit card|ssn|social security|aadhaar|pan card|passport copy|routing number|otp)\b",
    re.IGNORECASE,
)
_UNREALISTIC_SALARY_RE = re.compile(
    r"\b(earn \$?\d{4,}\s*(per|a|/)\s*(day|week)|work 1 hour|easy money|unlimited income|no experience \$?\d{3,})\b",
    re.IGNORECASE,
)
_PERSONAL_CONTACT_RE = re.compile(
    r"\b([a-z0-9._%+-]+@(gmail|yahoo|hotmail|outlook|protonmail)\.com|whatsapp\s*[:\-]?\s*\+?\d|telegram\s*[:\-]?\s*@?\w+)\b",
    re.IGNORECASE,
)
_SHORT_URL_RE = re.compile(
    r"\b(bit\.ly|tinyurl\.com|goo\.gl|t\.co|rb\.gy|wa\.me|t\.me)/\S+",
    re.IGNORECASE,
)


def analyze_rule_based_risk(
    req: JobScanRequest,
) -> Tuple[int, str, List[RiskIndicator], List[str], List[str]]:
    """Evaluate heuristic red flags and positive completeness signals.

    Returns:
        (risk_score, risk_category, suspicious_indicators, positive_indicators, recommendations)
    """
    combined = " ".join(
        [
            req.title,
            req.company_name,
            req.company_profile,
            req.salary_range,
            req.description,
            req.requirements,
            req.benefits,
            req.application_instructions,
            req.contact_info,
        ]
    )

    indicators: List[RiskIndicator] = []
    positives: List[str] = []
    recommendations: List[str] = []
    score = 0

    if _FEE_RE.search(combined):
        score += 35
        indicators.append(
            RiskIndicator(
                code="UPFRONT_FEE",
                title="Upfront Fee or Payment Request",
                severity="high",
                explanation="Posting mentions registration fees, deposits, or upfront payments—a primary hallmark of employment scams.",
            )
        )
        recommendations.append("Never pay registration, training, or equipment fees to an employer before starting.")

    if _SENSITIVE_INFO_RE.search(combined):
        score += 25
        indicators.append(
            RiskIndicator(
                code="SENSITIVE_DATA",
                title="Sensitive Personal/Financial Info Requested",
                severity="high",
                explanation="Posting references bank details, IDs, or SSN/Aadhaar/PAN early in the hiring process.",
            )
        )
        recommendations.append("Do not share bank account, national ID, or OTP details prior to verified onboarding.")

    unrealistic_pay = bool(_UNREALISTIC_SALARY_RE.search(combined))
    if unrealistic_pay:
        score += 20
        indicators.append(
            RiskIndicator(
                code="UNREALISTIC_PAY",
                title="Unrealistic Compensation Claims",
                severity="high",
                explanation="Claims unusually high daily/weekly earnings with minimal effort or experience.",
            )
        )

    if _SHORT_URL_RE.search(combined):
        score += 15
        indicators.append(
            RiskIndicator(
                code="SUSPICIOUS_LINK",
                title="Shortened or Off-Platform Application Link",
                severity="medium",
                explanation="Uses URL shorteners or direct chat links (bit.ly, wa.me, t.me) that obscure the real destination.",
            )
        )
        recommendations.append("Avoid clicking shortened links; navigate directly to the company's official careers page.")

    if _PERSONAL_CONTACT_RE.search(combined):
        score += 15
        indicators.append(
            RiskIndicator(
                code="PERSONAL_CONTACT",
                title="Unofficial / Personal Contact Channel",
                severity="medium",
                explanation="Uses free webmail (Gmail/Yahoo) or messaging apps (WhatsApp/Telegram) instead of a corporate domain.",
            )
        )
        recommendations.append("Verify the recruiter's identity via the company's official career portal or LinkedIn page.")

    if _URGENCY_RE.search(combined):
        score += 15
        indicators.append(
            RiskIndicator(
                code="URGENCY_PRESSURE",
                title="High-Urgency or No-Interview Claims",
                severity="medium",
                explanation="Uses pressure tactics ('instant offer', 'no interview', 'apply within 24 hours').",
            )
        )

    if not req.company_profile.strip() and not req.company_name.strip():
        score += 12
        indicators.append(
            RiskIndicator(
                code="MISSING_COMPANY",
                title="Missing Company Identity & Profile",
                severity="medium",
                explanation="No verifiable company name or organizational background was provided.",
            )
        )
        recommendations.append("Search the company name independently and confirm a legitimate corporate website exists.")
    elif len(req.company_profile.strip()) >= 40:
        positives.append("Detailed company profile provided.")

    if not req.has_company_logo:
        score += 5
    else:
        positives.append("Company logo metadata is present.")

    if req.has_questions:
        positives.append("Includes structured screening questions for applicants.")

    if (req.has_salary_info or req.salary_range.strip()) and not unrealistic_pay:
        positives.append("Salary range is explicitly disclosed.")

    if len(req.requirements.strip()) >= 40 and score < 55:
        positives.append("Clear role qualifications and requirements are listed.")

    if len(req.description.strip()) < 100:
        score += 10
        indicators.append(
            RiskIndicator(
                code="VAGUE_DESCRIPTION",
                title="Very Short / Vague Job Description",
                severity="low",
                explanation="Description lacks concrete day-to-day responsibilities.",
            )
        )

    risk_score = min(100, score)
    if risk_score >= 55:
        risk_category = "High Risk"
    elif risk_score >= 25:
        risk_category = "Moderate Risk"
    else:
        risk_category = "Low Risk"

    if not recommendations:
        if risk_score >= 25:
            recommendations.append("Cross-check the job posting on the company's official website before applying.")
        else:
            recommendations.append("Standard due diligence: confirm the interviewer's corporate email domain during scheduling.")

    return risk_score, risk_category, indicators, positives, recommendations
