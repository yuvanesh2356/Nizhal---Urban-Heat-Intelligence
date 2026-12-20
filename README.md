# NIZHAL (நிழல்) — Urban Heat Intelligence & Cooling Optimizer

**Intelligent Urban Heat Monitoring & Cooling Solutions · Chennai, Tamil Nadu**

A production-grade, hackathon-ready urban heat decision-support platform designed for Greater Chennai Corporation (GCC). Built with React 19, TypeScript, Tailwind CSS, Leaflet GIS, FastAPI, GeoPandas, Rasterio, Scikit-learn, and Google OR-Tools CP-SAT.

---

## Comprehensive Project Documentation

Detailed technical and product documentation is available in the [`docs/`](./docs) directory:

1. **[Project Overview (`docs/PROJECT_OVERVIEW.md`)](./docs/PROJECT_OVERVIEW.md)**: Problem statement, executive summary, objectives, target users, and core novelties.
2. **[Feature Documentation (`docs/FEATURE_DOCUMENTATION.md`)](./docs/FEATURE_DOCUMENTATION.md)**: Complete guide to every module, user workflow, input parameter, and output.
3. **[Technical Architecture (`docs/TECHNICAL_ARCHITECTURE.md`)](./docs/TECHNICAL_ARCHITECTURE.md)**: Full-stack architecture, GIS pipeline, Google OR-Tools model, and REST API specification.
4. **[Data & Methodology (`docs/DATA_AND_METHODOLOGY.md`)](./docs/DATA_AND_METHODOLOGY.md)**: Remote sensing formulas (LST, NDVI, NDBI), QA masking, planning models, and limitations.
5. **[Installation & Setup Guide (`docs/INSTALLATION_AND_SETUP.md`)](./docs/INSTALLATION_AND_SETUP.md)**: Step-by-step instructions for Windows, Linux, and macOS.
6. **[Hackathon Presentation (`docs/HACKATHON_PRESENTATION.md`)](./docs/HACKATHON_PRESENTATION.md)**: Pitch deck, judging walkthrough script, and impact narrative.

---

## Fastest Startup

Requirements: **Python 3.12+**, **Node.js 20+**, npm, and an internet connection for initial dependency installation.

### Windows (PowerShell / CMD)
```powershell
# In the urban-heat root folder
.venv\Scripts\python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

### Linux / macOS
```bash
# In the urban-heat root folder
.venv/bin/python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

Open **`http://localhost:8000`**.  
Interactive Swagger API documentation: **`http://localhost:8000/docs`**.

The release includes built frontend assets, actual clipped Landsat bands, processed statistics and ward polygons. No API keys, Earth Engine account or satellite download are needed for the included demo. Basemap tiles require internet; ward geometry, analysis, optimization and reports run locally.

For hot-reload development, after setup:

```bash
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to FastAPI at port 8000. `scripts/dev.sh` stops its backend process when the frontend exits.

## PostgreSQL/PostGIS with Docker

```bash
docker compose up --build
```

Open **http://localhost:8000**. The Compose stack starts PostGIS, waits for its health check, builds React, and serves React and the API from one origin. Scenario records live in PostgreSQL. Ward geometry is ingested into a spatially indexed `geometry(Geometry,4326)` column. Raster analytics use GeoPandas/Rasterio in Python; they do not run inside PostGIS.

The database and imported datasets use named volumes and survive restarts. `docker compose down` preserves them. The application binds to localhost by default. Default database credentials are local-demo credentials; use `POSTGRES_PASSWORD` for a different local password. This MVP has no multi-user authentication and is intended for a single-operator hackathon demo, not public multi-tenant hosting.

**Verification limit:** Docker and PostgreSQL binaries were unavailable in the build environment. This path is implemented but not executed there. The fully working and tested execution path is FastAPI + persistent SQLite. The managed browser preview also could not access the Python virtual environment, so interactive browser QA is unverified. No public deployment is claimed.

## Online Deployment Guide (Vercel + Render)

NIZHAL is configured for a split production deployment:
- **Frontend (React + Vite):** Deployed on **Vercel** (`frontend/vercel.json`)
- **Backend (FastAPI + Geospatial + OR-Tools):** Deployed on **Render** (`render.yaml` + `Dockerfile.backend`)

*(For local/VPS single-origin Docker deployment with PostGIS, see `compose.yaml` and `Dockerfile` above.)*

### Step 1: Deploy the FastAPI Backend on Render

1. Push the project to GitHub/GitLab (or connect your repository in Render).
2. **Option A — Blueprint (`render.yaml`):**
   - In Render Dashboard, click **New → Blueprint** and select this repository.
   - Render automatically reads `render.yaml` and builds `Dockerfile.backend` (`backend/`, `data/`, `scripts/`).
3. **Option B — Manual Docker Web Service:**
   - **Runtime:** Docker
   - **Dockerfile Path:** `./Dockerfile.backend`
   - **Health Check Path:** `/api/health`
4. **Option C — Native Python Web Service (without Docker):**
   - **Build Command:** `pip install -r backend/requirements.txt`
   - **Start Command:** `python -m uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port ${PORT:-8000}`
5. **Render Environment Variables:**
   - `CORS_ORIGIN_REGEX`: `https://.*\.vercel\.app` (allows Vercel production & preview URLs)
   - `CORS_ORIGINS`: `https://your-vercel-app.vercel.app` (your exact Vercel production domain, no trailing slash)
   - `STATE_DIR`: `/app/data/state`
   - `DATABASE_URL` *(optional)*: PostgreSQL URI with **`postgis`** extension enabled (if omitted, SQLite is used)
6. After deploy, copy your Render backend URL (e.g., `https://nizhal-api.onrender.com`) and verify `https://nizhal-api.onrender.com/api/health` returns `{"status":"ok",...}`.

### Step 2: Deploy the React + Vite Frontend on Vercel

1. In Vercel Dashboard, click **Add New → Project** and import the same repository.
2. Set **Root Directory** to `frontend`.
3. Vercel reads `frontend/vercel.json` automatically:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. **Vercel Environment Variables (Required before build):**
   - `VITE_API_BASE_URL` = `https://your-render-backend.onrender.com` *(exact Render URL, NO trailing slash)*
5. Click **Deploy**.
6. Once deployed, copy your Vercel URL (e.g., `https://nizhal-urban-heat.vercel.app`), set it as `CORS_ORIGINS` on Render if not using `CORS_ORIGIN_REGEX`, and test the live app.

### Environment Variables Reference

See `.env.example` for the complete template:

| Variable | Where | Required | Default | Description |
|---|---|---|---|---|
| `VITE_API_BASE_URL` | Vercel | **Yes** (prod) | *(empty → same-origin)* | Render backend base URL (no trailing slash), baked into Vite bundle at build time. |
| `CORS_ORIGINS` | Render | **Yes** (or regex) | *(unset)* | Comma-separated allowed Vercel frontend origins. |
| `CORS_ORIGIN_REGEX` | Render | Optional | *(unset)* | Regex for allowed origins (e.g. `https://.*\.vercel\.app`). |
| `PORT` | Render | Auto-injected | `8000` | Port Uvicorn listens on. |
| `STATE_DIR` | Render | No | `data/state` | SQLite directory when `DATABASE_URL` is unset. |
| `DATABASE_URL` | Render | No | *(unset → SQLite)* | PostgreSQL connection string (**must have `postgis` enabled**). |

### Production Notes & Limitations
- **Ephemeral Filesystem on Render Free Tier:** Without `DATABASE_URL` (PostGIS) or a mounted persistent disk on a paid Render Starter plan, saved scenarios (`scenarios.db`) and uploaded Landsat/Population files (`data/observed.json`, `data/population.json`) reset on service restart/spin-down.
- **Cold Starts & Memory:** Render Free instances spin down after inactivity (~30–60s cold start). Loading GeoPandas + Rasterio + OR-Tools typically requires **512 MB–1 GB RAM** (1 GB+ recommended for custom Landsat ZIP uploads).

## What works

| Feature | Implementation |
|---|---|
| Chennai heat map | 200 historical ward polygons; Leaflet pan/zoom, fit, tooltips, click selection and five metric layers |
| Satellite LST | Real Landsat 8 C2 L2 ST_B10, scaled to Celsius, with QA masking |
| NDVI / NDBI | Derived from scaled red, NIR and SWIR reflectance |
| Ward risk | Explicit fixed-anchor index; sortable-by-risk table and ward search |
| Population exposure | Clearly simulated default; validated complete ward-total CSV import |
| Cooling recommendations | Explainable expert rules ranking four interventions; no claimed trained predictive model |
| What-if simulation | Multi-ward plans, quantity sliders, capacities, before/after LST, costs and weighted cooling |
| Budget optimization | OR-Tools CP-SAT, integer units, budget/capacity/cooling caps, optional risk-priority weighting |
| Analytics | Histogram, vegetation-temperature scatter, ward table and Scikit-learn K-means clustering |
| Persistence | Named scenarios with inputs, result and data provenance; reload recalculates against current data |
| Reports | Ward CSV and downloadable scenario PDF generated on the backend |
| Data ingestion | Bounded Landsat ZIP import, grid validation, QA processing and population CSV import |

## Included real data and honest limits

- **Satellite:** `LC08_L2SP_142051_20250315_02_T1`, acquired **2025-03-15**. Catalog scene cloud cover: **0.55%**, a whole-scene metadata value, not a Chennai-specific cloud percentage. Retrieved from the Microsoft Planetary Computer public Landsat collection. All six clipped bands are included. This is a historical observation, not live heat/weather.
- **Boundaries:** DataMeet Municipal Spatial Data, `Chennai/Wards.geojson`. The source has 201 records. Its `Ward_No = 0` St. Thomas Mount record is excluded; numbered wards 1–200 remain. Historical boundary validity against current GCC wards has not been established. Original unsimplified data is retained; working polygons are validity-repaired and lightly simplified. Use a verified boundary crosswalk for Census imports.
- **Population:** seeded synthetic ward density × real ward area, **not Census/WorldPop**. The synthetic sum is not an estimate of Chennai’s actual population. All exposure and population-weighted optimization results therefore remain demonstrations even in observed-satellite mode.
- **Effects/costs/capacities:** illustrative planning assumptions, not measured outcomes, procurement estimates or validated causal predictions. No land-acquisition or long-term maintenance costs are included.
- **AI/ML:** recommendations are rule-based expert decision support. K-means supplies descriptive clusters. There is no fitted cooling prediction model and no accuracy/R² claim.
- **Coverage:** at least 10 valid pixels and 20% clear support per ward are required. Ward averages can still have cloud-related sampling bias. Thermal data are on a 30 m grid but have coarser native thermal information (Landsat 8 thermal approximately 100 m). They cannot resolve individual roofs.
- One historical scene supports spatial exploration; it does not establish a warming trend, seasonal baseline, daily air-temperature forecast, formal urban-rural heat-island intensity, or medical heat-risk forecast.

See `data/SOURCES.md`, the original STAC item and the SHA-256 manifest for reproducibility.

## Architecture

```mermaid
flowchart TD
  UI[React + Leaflet] --> API[FastAPI]
  API --> GEO[GeoPandas + Rasterio]
  API --> MODEL[Planning rules + OR-Tools]
  API --> DB[PostGIS or SQLite]
  API --> EXPORT[CSV + PDF reports]
  GEO --> INPUT[Ward geometry + Landsat + population]
```

- `frontend/src/main.tsx`: dashboard, map lifecycle, user flows and API requests.
- `frontend/src/style.css`: responsive design and Tailwind entrypoint.
- `backend/app/main.py`: typed API endpoints, validation, imports and reports.
- `backend/app/data.py`: real ward preparation, deterministic demo mode and provenance.
- `backend/app/raster.py`: QA masking, spectral indices and zonal statistics.
- `backend/app/engine.py`: transparent intervention model and optimizer.
- `backend/app/store.py`: SQLite/PostGIS persistence adapter.
- `scripts/fetch_satellite.py`: repeatable catalog search and clipped COG retrieval.
- `scripts/process_satellite.py`: recompute observed ward statistics.

## Scientific and planning methods

Landsat 8/9 Collection 2 Level-2 scaling:

```text
LST_C = ST_B10_DN × 0.00341802 + 149 − 273.15
reflectance = SR_DN × 0.0000275 − 0.2
NDVI = (NIR − red) / (NIR + red)
NDBI = (SWIR − NIR) / (SWIR + NIR)
```

QA_PIXEL bits 0–5 exclude fill, dilated cloud, cirrus, cloud, shadow and snow. Nonzero QA_RADSAT pixels, zero band values and invalid spectral ratios are excluded. All rasters must share a CRS, affine transform and dimensions. Statistics use pixel-center polygon masks. Coverage includes the fraction of a ward outside the raster footprint. Area uses UTM zone 44N (EPSG:32644). City means weight valid ward means by ward area, not by pixel count.

Risk is a planning index:

```text
heat = clip((LST − 28) / 18, 0, 1)
vegetation_deficit = clip(1 − (NDVI + 0.1) / 0.8, 0, 1)
built_up = clip((NDBI + 0.3) / 0.8, 0, 1)
risk = 100 × (0.65 heat + 0.20 vegetation_deficit + 0.15 built_up)
High: ≥65; Elevated: ≥45; Moderate: below 45; missing: No data
```

Exposure is the sum of whole-ward population totals where mean LST ≥38°C. This threshold is illustrative and does not establish a health hazard or exposure for an individual.

| Intervention unit | Cost, ₹ lakh | Base cooling coefficient | Maturity assumption |
|---|---:|---:|---:|
| 100 trees | 6 | 0.16 | 5 years |
| 1,000 m² cool-roof coating | 8 | 0.20 | 1 year |
| 1,000 m² pocket park | 18 | 0.28 | 3 years |
| 500 m green corridor | 12 | 0.22 | 5 years |

Ward cooling per unit = base coefficient × suitability / max(0.5, ward area in km²). Vegetation interventions use `max(0.2, 1 − NDVI)` suitability; cool roofs use `max(0.2, 0.6 + NDBI)`. The maximum total modeled ward-average surface cooling is 2°C. Values are assumptions chosen for a transparent demonstration, not literature-derived estimates. Sites require ground verification, ownership checks, survival/maintenance plans and accessible space.

Capacities are integer area proxies: trees `4 × area`, parks `1.5 × area`, corridors `2 × area`, roofs `8 × built-up proxy × area`; truncated and bounded to 1–12 units. They do not prove land or roof availability.

The solver maximizes `Σ(population × modeled cooling)` with an optional multiplier `(1 + risk/100)`. Costs are whole-lakh units; fractional budgets are floored for allocation. Quantized integer benefits and effects support CP-SAT. Status is shown as OPTIMAL or FEASIBLE; a 10-second limit can return a feasible plan rather than a proven optimum. A zero/unaffordable budget correctly returns an empty plan. The simulator and optimizer share the same cost/effect functions.

City population-weighted cooling divides the sum of selected-ward population × cooling by the whole city's population proxy. Population in selected wards counts each ward once and is **not** a count of directly cooled residents.

## Import real data

### Landsat ZIP

Use **Data & methods → Import Landsat ZIP**. Place these exact filenames at the ZIP root:

```text
ST_B10.tif
SR_B4.tif
SR_B5.tif
SR_B6.tif
QA_PIXEL.tif
QA_RADSAT.tif
metadata.json
```

Example metadata:

```json
{"source":"USGS Landsat C2 L2, your download source","scene_id":"your actual Landsat scene ID","date":"2025-03-15"}
```

Use unscaled Landsat 8/9 C2 L2 digital numbers. Clip all bands to Chennai and align grids before importing. Limits: 100 MB compressed, 300 MB expanded and 20 million pixels per raster. Files are read by exact basename, never extracted to arbitrary user paths. An import replaces the active observed dataset atomically. Source/date metadata is user supplied; the server validates presence and date format, not its authenticity. Old scenes are not automatically retained.

The included raster bundle can be regenerated with:

```bash
.venv/bin/python scripts/fetch_satellite.py
.venv/bin/python scripts/process_satellite.py
```

The fetch script searches January–May 2025 and selects the lowest-cloud qualifying L2SP scene. A later catalog change could select a different item; inspect `metadata.json`. No signed access URLs are saved. Do not disable TLS verification; configure your organization’s CA bundle if needed.

### Population CSV

Fill `data/population-template.csv`, with one nonnegative integer count for each ward 1–200, and no duplicate IDs. In **Data & methods**, provide the source, year and boundary-alignment information, then import it. Incomplete or duplicate files are rejected without replacing the current data. User-supplied provenance is displayed as imported, not independently verified. A new import clears the active scenario; saved allocations can be reloaded and recalculated.

## API endpoints

| Method / path | Purpose |
|---|---|
| GET `/api/health` | Runtime, database backend and observed-data availability |
| GET `/api/wards?mode=observed` | GeoJSON, statistics and provenance; `demo` also supported |
| GET `/api/wards/{id}/recommendations` | Explainable recommendations and capacity |
| POST `/api/simulate` | Validated multi-ward plan |
| POST `/api/optimize` | Budget allocation with OR-Tools |
| GET/POST `/api/scenarios` | List/save persistent scenarios |
| GET `/api/report.csv` | Ward-level download |
| POST `/api/report.pdf` | Scenario PDF |
| POST `/api/import/landsat` | Multipart ZIP import |
| POST `/api/import/population` | Multipart CSV plus source |
| GET `/api/clusters` | K-means descriptive grouping |

Example:

```bash
curl -X POST http://localhost:8000/api/optimize \
  -H 'Content-Type: application/json' \
  -d '{"mode":"observed","budget_lakh":100,"kinds":["trees","roofs","parks","corridors"],"equity":true}'
```

## Test and verify

```bash
npm --prefix frontend run build
(cd backend && ../.venv/bin/python -m pytest -q)
.venv/bin/python scripts/smoke_test.py
```

Verified during delivery:

- TypeScript checking and production Vite build pass.
- Automated tests cover 200 real ward IDs, observed data, numerical scaling/QA masking, budget/capacity invariants, small-instance exhaustive optimality comparison, zero/invalid scenarios, saving, downloads, population validation and clustering.
- Live HTTP smoke test launches Uvicorn, serves the compiled React page, retrieves observed GeoJSON/CSV, solves a ₹100 lakh plan and generates its PDF.
- Satellite reprocessing succeeds for all 200 numbered wards.
- Docker/PostGIS runtime and browser interaction verification are outstanding, as explained above.

See `TEST_RESULTS.md` for exact results and remaining limitations.

## Three-minute judging walkthrough

1. Open Heat explorer in **Landsat observation** mode; point out the historical scene date and simulated-population banner.
2. Toggle NDVI and Built-up. Select a ward, inspect its actual LST and transparent recommendation.
3. Open What-if simulator; add cool roofs or trees, run a scenario, then add a second ward.
4. Open Cooling optimizer, set ₹100 lakh, select all intervention types, run and show the solver status and budget constraint.
5. Refine/save the plan, download the PDF and ward CSV.
6. Show Data & methods, the actual bands, explicit assumptions, CSV/ZIP import paths and source provenance.

The strongest demo is an honest one: real satellite measurements, explainable planning, transparent limits, and a functioning end-to-end workflow.
