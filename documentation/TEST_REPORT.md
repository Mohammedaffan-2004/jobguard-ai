# Automated Test & Verification Report

## Summary

| Layer | Tool | Tests Run | Passed | Failed | Status |
|-------|------|-----------|--------|--------|--------|
| Backend API & Validation | Pytest | 7 | 7 | 0 | **PASS** |
| Backend ML & Consistency | Pytest | 4 | 4 | 0 | **PASS** |
| Frontend UI & Integration | Vitest + RTL | 4 | 4 | 0 | **PASS** |
| Frontend TypeScript + Production Build | `tsc -b && vite build` | 1 | 1 | 0 | **PASS** |

## Backend Test Cases (`backend/tests/`)

1. `test_health_endpoint` — Verifies `/api/health` returns dataset state, player count, and match count.
2. `test_validate_invalid_file_type` — Rejects non-CSV uploads cleanly.
3. `test_validate_missing_columns` — Identifies invalid schemas and lists missing required columns.
4. `test_validate_detects_duplicates_and_missing` — Accurately counts duplicate rows and missing cells.
5. `test_dashboard_and_player_endpoints` — Validates KPI aggregations, player search, detail view, and 404 handling.
6. `test_compare_and_reports` — Verifies player comparison radar metrics and live CSV report generation.
7. `test_upload_aggregate_disables_consistency` — Confirms match-wise consistency returns HTTP 400 when only aggregate stats are loaded.
8. `test_consistency_scores_and_trends` — Confirms steady improving batter outscores volatile batter with lower CV and positive slope.
9. `test_consistency_declining_trend` — Confirms declining sequence is classified as `Declining` with negative slope.
10. `test_kmeans_clustering_pipeline` — Verifies StandardScaler + K-Means training, Silhouette score bounds `[-1, 1]`, and Joblib persistence.
11. `test_kmeans_insufficient_players_raises` — Verifies validation error when too few eligible players exist.

## Frontend Test Cases (`frontend/src/test/App.test.tsx`)

1. Renders Dashboard KPI cards from mocked API responses.
2. Navigates across sidebar modules (Dataset Management, Reports & Export).
3. Handles API errors gracefully with visible retry control.
4. Validates an uploaded CSV file and renders the Validation Report preview.

## Bugs Found & Fixed During Live Verification

1. **Cricsheet `all_matches.csv` Duplication Bug** — `cricsheet_parser.py` originally globbed `*.csv` excluding only `*_info.csv`, which also ingested the bundled `all_matches.csv` (45.5 MB), doubling every player's runs (e.g., V Kohli showed 18,672 instead of 9,336). **Fix:** Restricted parser strictly to numeric match files (`f.stem.isdigit()`). Rebuilt dataset and verified exact IPL stats: 739 players, 18,768 match records, 1,243 matches, 381,235 total runs, V Kohli = 9,336 runs (Avg 40.42, SR 134.80).
2. **Test Artifact Pollution Bug** — `test_api.py` originally overwrote `backend/models/kmeans_classifier.joblib` with the 3-player fixture model. **Fix:** Patched `MODEL_ARTIFACT_PATH` to `tmp_path` inside the pytest fixture and retrained the live model (4 clusters, 355 players, Silhouette Score = `0.2653`, Inertia = `626.23`).
3. **Frontend Vite Build Config** — Added missing `@vitejs/plugin-react` devDependency and `src/vite-env.d.ts` type reference so both `vitest` and `tsc -b && vite build` succeed cleanly.
