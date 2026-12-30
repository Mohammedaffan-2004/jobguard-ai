# System Architecture

```mermaid
flowchart LR
    A["Cricsheet IPL CSV2\n(or User CSV Upload)"] --> B["Preprocessing &\nValidator"]
    B --> C["CricketDataStore\n(Pandas DataFrames)"]
    C --> D["K-Means Clustering\n(StandardScaler + Silhouette)"]
    C --> E["Consistency Analyzer\n(CV, IQR, OLS Slope)"]
    D --> F["FastAPI REST API\n(/api/*)"]
    E --> F
    C --> F
    F --> G["React + TypeScript\nFrontend (Vite)"]
    G --> H["Interactive Charts\n(Recharts)"]
    G --> I["CSV Report\nDownloads"]
```

## Layer Breakdown

### 1. Data & Preprocessing Layer (`backend/app/preprocessing/`)
- `cricsheet_parser.py`: Converts raw Cricsheet ball-by-ball match files into `ipl_match_batting_logs.csv` and `ipl_batting_stats.csv`. Only numeric match files (`f.stem.isdigit()`) are parsed to avoid duplicating records from `all_matches.csv`.
- `validator.py`: Detects dataset schema (`match_wise`, `aggregate`, or `invalid`), counts missing cells, detects duplicate rows, normalizes column aliases, and generates a safe 10-row preview.

### 2. Machine Learning & Analytics Layer (`backend/app/ml/`)
- `clustering.py`: Applies `StandardScaler` + `KMeans`, computes the Elbow curve (`k = 2..8`) with Silhouette scores, assigns interpretable role labels from cluster centroids, and persists model artifacts via `joblib`.
- `consistency.py`: Computes mean, sample standard deviation, CV, IQR, 20+ score rate, single-digit failure rate, composite consistency score (0–100), and OLS trend line strictly from match-wise logs.

### 3. API Layer (`backend/app/api/routes.py`)
- FastAPI router exposing typed REST endpoints backed by Pydantic v2 schemas and CORS middleware.

### 4. Presentation Layer (`frontend/src/`)
- React 18 SPA organized into `layout/`, `pages/`, `components/`, `services/`, `types/`, and `utils/`.
- Communicates with the FastAPI backend via Axios (`/api` proxied through Vite in development).
- Renders responsive dark-navy UI with Tailwind CSS v4 and interactive Recharts visualizations.
