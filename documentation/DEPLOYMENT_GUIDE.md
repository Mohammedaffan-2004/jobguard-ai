# Free Deployment Guide — GitHub + Render + Vercel

Deploy **CricPulse ML** for free so you can share a live URL with your class teacher and college group.

> **Important:** The processed genuine Cricsheet IPL CSV files (`dataset/processed/ipl_batting_stats.csv` and `dataset/processed/ipl_match_batting_logs.csv`) are **included** in the repo (not ignored in `.gitignore`), so Render starts up with the full 1,243-match dataset automatically!

---

## Step 1: Push Project to GitHub

1. Create a free account at [https://github.com](https://github.com) and click **New repository** (e.g., `cricpulse-ml`).
2. Since `git` is not installed on this PC yet, either:
   - **Option A (Recommended):** Install **Git for Windows** from [https://git-scm.com/download/win](https://git-scm.com/download/win) (or **GitHub Desktop** from [https://desktop.github.com](https://desktop.github.com)).
   - Then run inside `d:\cricket-perfomer-ml`:
     ```powershell
     git init
     git add .
     git commit -m "Initial commit: CricPulse ML MCA Mini Project"
     git branch -M main
     git remote add origin https://github.com/<YOUR_USERNAME>/cricpulse-ml.git
     git push -u origin main
     ```
   - **Option B (No Git install):** On your empty GitHub repo page, click **uploading an existing file** and drag/drop everything except `backend/.venv`, `frontend/node_modules`, `frontend/dist`, and `dataset/raw`.

---

## Step 2: Deploy FastAPI Backend on Render (Free)

1. Sign in at [https://render.com](https://render.com) using your **GitHub** account.
2. Click **New + → Web Service** and connect your `cricpulse-ml` repository.
   *(Tip: Render automatically detects [`render.yaml`](../render.yaml) if you choose **New + → Blueprint**!)*
3. Or configure manually:
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** `Free`
   - **Environment Variables:**
     - `PYTHON_VERSION` = `3.11.9`
     - `ALLOWED_ORIGINS` = `*` *(or set to your exact Vercel URL after Step 3 for tighter security)*
4. Click **Create Web Service** and wait ~2–3 minutes.
5. Copy your live backend URL (e.g., `https://cricpulse-ml-api.onrender.com`).
   Verify it works by opening `https://cricpulse-ml-api.onrender.com/api/health`.

> Note: Render free tier spins down after 15 minutes of inactivity. The first request when your teacher opens it may take ~30–50 seconds to wake up.

---

## Step 3: Deploy React Frontend on Vercel (Free)

1. Sign in at [https://vercel.com](https://vercel.com) using your **GitHub** account.
2. Click **Add New → Project** and import your `cricpulse-ml` repository.
3. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Environment Variables:**
     - `VITE_API_URL` = `https://cricpulse-ml-api.onrender.com/api` *(replace with your actual Render URL + `/api`)*
4. Click **Deploy**.
5. In ~1 minute you will get a live public link like:
   `https://cricpulse-ml.vercel.app`

Share that Vercel link in your college group!
