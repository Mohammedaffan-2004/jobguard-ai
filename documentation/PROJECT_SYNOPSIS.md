# Project Synopsis

## Title
**Cricket Player Performance Analysis and Intelligent Role Classification Using Machine Learning**

## Problem Statement
Traditional cricket scorecards focus on raw totals (runs, averages, strike rates) without systematically quantifying **innings-to-innings consistency** or objectively grouping players into statistical batting roles. Coaches, analysts, and fans need an interactive, data-driven platform that transforms historical ball-by-ball match records into actionable insights.

## Objectives
1. Parse and preprocess genuine ball-by-ball T20 cricket data (Cricsheet official IPL CSV2 archives) into clean match-wise batting logs and aggregated career metrics.
2. Provide an interactive analytics dashboard covering player search, career breakdowns, season trends, and multi-player comparisons.
3. Implement unsupervised Machine Learning (**K-Means Clustering** with **StandardScaler** normalization and **Silhouette Score** evaluation) to classify batters into interpretable statistical roles.
4. Build a **Performance Consistency Analyzer** using a documented mathematical formula on genuine match-wise innings to measure variance, reliability, and improving/declining/stable form trends.
5. Support custom CSV dataset uploads with schema validation, missing-value detection, duplicate detection, and live CSV report exports.

## Methodology
- **Data Acquisition:** Genuine T20 match records from Cricsheet (`ipl_male_csv2.zip`). Each numeric match CSV is parsed individually (excluding summary files like `all_matches.csv` and `*_info.csv`). Wides are excluded from balls faced; super overs (innings ≥ 3) are excluded.
- **ML Pipeline:** Numerical batting features (`batting_average`, `strike_rate`, `boundary_pct`, `dot_ball_pct`, `runs_per_innings`) are standardized using `StandardScaler`. K-Means (`random_state=42, n_init=10`) is trained for `k` clusters and evaluated via Silhouette Score and Inertia (Elbow method).
- **Consistency Score (Match-Wise Only):**
  - `CV = std_dev(runs) / mean(runs)`
  - `stability = 100 / (1 + CV)`
  - `Score = 0.50 * stability + 0.30 * (20+ Innings %) + 0.20 * (100 - Single-Digit %)`
  - Trend classified using OLS linear regression slope over chronological innings (`>= +0.12`: Improving, `<= -0.12`: Declining, otherwise Stable).
- **Note on Scope:** Match-wise consistency is strictly disabled whenever an uploaded CSV contains only aggregate career/season stats.

## Expected Outcomes
A fully tested, responsive full-stack sports analytics web application suitable for academic demonstration and real-world T20 batting evaluation.
