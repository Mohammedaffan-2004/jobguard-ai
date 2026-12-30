# API Documentation

Base URL: `http://127.0.0.1:8000`  
Interactive Swagger UI: `http://127.0.0.1:8000/docs`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service status, active dataset name, player & match counts. |
| `GET` | `/api/dataset/info` | Detailed active dataset metadata and seasons covered. |
| `POST` | `/api/dataset/validate` | Multipart CSV upload for schema validation, missing/duplicate detection, and preview without replacing active dataset. |
| `POST` | `/api/dataset/upload` | Validate, preprocess, and activate a custom match-wise or aggregate CSV dataset. |
| `POST` | `/api/dataset/reset` | Restore the default processed Cricsheet IPL T20 dataset. |
| `GET` | `/api/dashboard/summary?min_innings=10` | KPI totals, top scorers, season trend, SR distribution, and ML cluster breakdown. |
| `GET` | `/api/players?search=&min_innings=1&sort_by=runs&order=desc&limit=50&offset=0` | Searchable, sortable player list enriched with ML cluster and consistency scores. |
| `GET` | `/api/players/{player_name}` | Individual player career stats, season breakdown, recent match logs, and consistency metrics. |
| `POST` | `/api/compare` | Compare 2–6 players (`{"players": ["V Kohli", "RG Sharma"]}`) with normalized radar metrics. |
| `POST` | `/api/ml/train` | Train K-Means clustering (`n_clusters`, `min_innings`, `features`) and return Silhouette score, Elbow data, and assignments. |
| `GET` | `/api/ml/results` | Fetch latest trained K-Means clustering results. |
| `GET` | `/api/consistency?min_innings=15&trend=all&limit=50` | Consistency leaderboard filtered by minimum innings and trend. |
| `GET` | `/api/consistency/{player_name}` | Match-wise consistency score, CV, IQR, OLS slope, and rolling series for a player. |
| `GET` | `/api/reports/players.csv` | Download enriched player analysis report as CSV. |
| `GET` | `/api/reports/classification.csv` | Download ML classification assignments as CSV. |
| `GET` | `/api/reports/consistency.csv?min_innings=10` | Download consistency analyzer report as CSV. |
| `POST` | `/api/reports/comparison.csv` | Download selected player comparison as CSV. |
