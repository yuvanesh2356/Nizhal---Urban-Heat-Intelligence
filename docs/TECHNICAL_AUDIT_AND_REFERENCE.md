# NIZHAL (நிழல்) — Complete Technical Audit & Single-Source-of-Truth Reference

**Platform:** NIZHAL (நிழல்) — Urban Heat Intelligence & Computational Planning Support Platform  
**Target Geography:** Greater Chennai Corporation (GCC), Tamil Nadu, India (200 Wards, 15 Zones)  
**Audit Basis:** Direct inspection of source code, datasets, configuration files, and live Python verification (no claims inferred from README/PPTs alone)

---

## 1. System Architecture & Component Communication

NIZHAL is a decoupled **React SPA + FastAPI** web application. It supports two runtime topologies:
1. **Single-Origin (Local / Docker Compose):** FastAPI (`backend/app/main.py`) serves both `/api/*` JSON/PDF/CSV endpoints and the compiled React bundle (`frontend/dist/`).
2. **Split-Origin (Vercel + Render):** Vercel serves `frontend/dist/` (`frontend/vercel.json`) and calls the Render-hosted FastAPI backend (`Dockerfile.backend`, `render.yaml`) via `VITE_API_BASE_URL` with `CORSMiddleware`.

```text
┌─────────────────────────────┐         HTTPS / JSON / Multipart        ┌──────────────────────────────────┐
│  React 19 + TypeScript SPA  │ ──────────────────────────────────────► │  FastAPI Backend (Uvicorn)       │
│  • Leaflet 1.9.4 GIS Map    │                                         │  • main.py (REST + CORS + PDF)   │
│  • Custom SVG Charts        │ ◄────────────────────────────────────── │  • data.py (GeoJSON + Mode Data) │
│  • 5 Interactive Modules    │   GeoJSON / Allocations / CSV / PDF     │  • raster.py (Rasterio + QA)     │
└─────────────────────────────┘                                         │  • engine.py (Rules + OR-Tools)  │
                                                                        │  • store.py (SQLite / PostGIS)   │
                                                                        └────────────────┬─────────────────┘
                                                                                         │
                                                ┌────────────────────────────────────────┴────────────────────────┐
                                                ▼                                                                 ▼
                                  ┌──────────────────────────┐                                     ┌──────────────────────────────┐
                                  │ Static / Uploaded Data   │                                     │ Persistence Adapter          │
                                  │ • data/wards-source.geojson                                    │ • SQLite: data/state/        │
                                  │ • data/satellite/*.tif   │                                     │   scenarios.db (default)     │
                                  │ • data/observed.json     │                                     │ • PostGIS (if DATABASE_URL)  │
                                  └──────────────────────────┘                                     └──────────────────────────────┘
```

---

## 2. Complete Codebase Audit

### 2.1 Frontend Architecture (`frontend/src/`)
- **Stack:** React `^19.0.0`, TypeScript `~5.7.2`, Vite `^6.0.5`, Tailwind CSS `^3.4.17`, Leaflet `^1.9.4`, Lucide Icons `^0.468.0`.
- **Charting:** **No external charting library** (no Recharts, Chart.js, or D3). Both the LST distribution histogram and NDVI-vs-LST scatter plot in `CityAnalytics.tsx` are custom inline SVG/HTML components.
- **Map & Basemaps:** `MapView.tsx` uses Leaflet `L.geoJSON` over optional external tile layers (`Carto Positron`, `OpenStreetMap`, `Esri World Imagery`) with no paid API keys.
- **API Client:** `frontend/src/api.ts` wraps `fetch()` using `API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')`. `DataMethodology.tsx` uses `${API_BASE}/api/report.csv?mode=${mode}` for CSV download.

### 2.2 Backend Architecture (`backend/app/`)
- **Framework:** FastAPI `0.162.0`, Uvicorn `0.54.0`, Pydantic `2.14.3`.
- **Geospatial & Scientific Libraries:** `geopandas==1.2.0`, `rasterio==1.5.2`, `pyogrio==0.13.0`, `pyproj==3.8.0`, `shapely==2.2.0`, `numpy==2.5.4`, `pandas==3.1.1`, `scipy==1.18.1`, `scikit-learn==1.9.1`, `ortools==9.15.6755`, `reportlab==5.1.0`, `psycopg[binary]==3.3.8`.
- **API Endpoints (`backend/app/main.py`):**
  - `GET /api/health` — Returns runtime status, DB backend label, and `observed_available` boolean.
  - `GET /api/wards?mode={demo|observed}` — Returns 200-ward GeoJSON FeatureCollection, provenance metadata, and citywide summary.
  - `GET /api/options` — Returns intervention parameter dictionary (`OPTIONS`).
  - `GET /api/wards/{ward_id}/recommendations?mode={demo|observed}` — Returns rule-based intervention ranking for a ward.
  - `POST /api/simulate` — Validates allocations and computes before/after ward LST, risk, cost, and population-weighted cooling.
  - `POST /api/optimize` — Solves budget-constrained ILP via OR-Tools CP-SAT.
  - `GET /api/scenarios`, `POST /api/scenarios`, `DELETE /api/scenarios/{scenario_id}` — Scenario CRUD.
  - `GET /api/report.csv?mode={demo|observed}` — Streams 200-ward CSV export.
  - `POST /api/report.pdf` — Generates ReportLab A4 executive briefing PDF.
  - `POST /api/import/population` — Ingests validated 200-ward CSV (`<= 2 MB`), atomically writes `data/population.json`.
  - `POST /api/import/landsat` — Ingests bounded Landsat C2 L2 ZIP (`<= 100 MB` compressed, `<= 300 MB` uncompressed), computes zonal stats, atomically writes `data/observed.json`.
  - `GET /api/clusters?mode={demo|observed}` — Runs Scikit-learn `KMeans(n_clusters=3)` on standardized `[lst, ndvi, ndbi]`.

### 2.3 Database & Data Models (`backend/app/store.py`)
- **SQLite (Default):** Stored at `STATE_DIR/scenarios.db` (defaults to `data/state/scenarios.db`).
  - Table: `scenarios(id TEXT PRIMARY KEY, name TEXT NOT NULL, payload TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`.
- **PostgreSQL / PostGIS (Optional via `DATABASE_URL`):**
  - Creates `scenarios` table + `CREATE EXTENSION IF NOT EXISTS postgis` + `wards(id TEXT PRIMARY KEY, properties JSONB NOT NULL, geom geometry(Geometry,4326) NOT NULL)` with GIST spatial index.
- **Note on Persistence:** On Render's free tier (no persistent disk and no `DATABASE_URL`), SQLite and uploaded `observed.json`/`population.json` are ephemeral across container restarts.

### 2.4 Authentication, Configuration & Security
- **Authentication / Authorization:** **Not implemented.** Single-operator MVP with no user accounts, JWT/OAuth, or API keys.
- **Input & Upload Protections Implemented:**
  - Parameterized SQL (`?` / `%s`) in `store.py`.
  - Pydantic v2 `ConfigDict(extra='forbid')` on `Allocation`, bounded numeric fields (`0..12`, `0..100000`, `allow_inf_nan=False`).
  - Zip Slip / zip bomb prevention in `main.py` (`<= 100 MB` zip, `<= 300 MB` expanded, reads only 7 allowlisted basenames via `z.read(n)` into `TemporaryDirectory()`, `<= 20M` pixels/raster in `raster.py`).
  - `threading.Lock()` + `.tmp` atomic file replacement for `observed.json` and `population.json`.
  - Non-root `USER app` in `Dockerfile` and `Dockerfile.backend`; optional `CORSMiddleware` via `CORS_ORIGINS` / `CORS_ORIGIN_REGEX` (`allow_credentials=False`).
- **Security Gaps:** No auth on `DELETE /api/scenarios/{id}` or `POST /api/import/*`, no rate limiting, and no app-level security headers (`CSP`, `HSTS`).

---

## 3. Feature-Status Audit Table

> Statuses used strictly: `IMPLEMENTED`, `PARTIALLY IMPLEMENTED`, `PROTOTYPE / MOCK`, `PLANNED`, `NOT FOUND`.

| Feature | Status | Actual Implementation | Evidence / File |
|---|---|---|---|
| **Satellite data ingestion** | **IMPLEMENTED** | Offline retrieval script (`fetch_satellite.py`) queries Microsoft Planetary Computer STAC for Landsat 8/9 C2 L2 and clips 6 bands to Chennai; live upload endpoint (`POST /api/import/landsat`) validates ZIP, checks CRS/grid alignment, and updates `observed.json` atomically. **Sentinel-2 is NOT implemented.** | [`scripts/fetch_satellite.py`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/scripts/fetch_satellite.py), [`backend/app/main.py`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/backend/app/main.py), [`backend/app/raster.py`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/backend/app/raster.py) |
| **LST calculation** | **IMPLEMENTED** | Computes radiometric Land Surface Temperature in °C from Landsat C2 L2 `ST_B10` using USGS scaling (`DN * 0.00341802 + 149 - 273.15`), masked by `QA_PIXEL` (bits 0–5) and `QA_RADSAT == 0`, aggregated per ward with `>= 10` valid pixels and `>= 20%` coverage. | [`backend/app/raster.py`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/backend/app/raster.py#L9-L45) |
| **NDVI / NDBI** | **IMPLEMENTED** | Computes surface reflectance (`SR * 0.0000275 - 0.2`) from `SR_B4` (Red), `SR_B5` (NIR), `SR_B6` (SWIR), then `NDVI = (NIR - Red)/(NIR + Red)` and `NDBI = (SWIR - NIR)/(SWIR + NIR)`, filtered to finite values in `[-1, 1]`. | [`backend/app/raster.py`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/backend/app/raster.py#L11-L16) |
| **Heat hotspot detection** | **IMPLEMENTED** | Deterministic fixed-anchor composite Heat-Risk Index (`0–100`) combining `0.65 * heat + 0.20 * veg_deficit + 0.15 * built_up`; classifies `High` (`>= 65`), `Elevated` (`45–64.9`), `Moderate` (`< 45`). (Planning index, not a statistical Getis-Ord Gi* hotspot test.) | [`backend/app/engine.py`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/backend/app/engine.py#L10-L16), [`backend/app/data.py`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/backend/app/data.py#L32) |
| **Spatial clustering** | **PARTIALLY IMPLEMENTED** | Backend executes `StandardScaler` + `KMeans(n_clusters=3, random_state=42, n_init=10)` on `[lst, ndvi, ndbi]` and returns raw cluster IDs (`0, 1, 2`). **Bug:** Backend does not sort clusters by LST, while `CityAnalytics.tsx` hardcodes `0=Hotspot, 1=Moderate Urban, 2=Vegetated / Coastal` — inverted on observed data (`Cluster 2` is hottest at `42.30 °C`, `Cluster 1` is coolest at `39.44 °C`). | [`backend/app/main.py`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/backend/app/main.py#L142-L147), [`frontend/src/components/CityAnalytics.tsx`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/frontend/src/components/CityAnalytics.tsx#L443-L450) |
| **Population vulnerability** | **PROTOTYPE / MOCK** | Default population is **synthetic**: `int(area_km2 * rng.uniform(12000, 26000))` seeded by `ward_id * 73` (`8,089,868` total; `7,384,261` in wards `>= 38 °C`). Real CSV upload (`POST /api/import/population`) is implemented to replace it, but no Census/WorldPop data is bundled. | [`backend/app/data.py`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/backend/app/data.py#L25-L27), [`backend/app/main.py`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/backend/app/main.py#L102-L116) |
| **Cooling simulation** | **PROTOTYPE / MOCK** | Mathematical simulation engine (`simulate()`) works end-to-end with area normalization, suitability multipliers, capacity bounds (`1–12`), and a `2.0 °C` cap, plus SQLite/PostGIS persistence. However, all costs, base cooling coefficients, and capacity proxies are **illustrative developer assumptions**, not physically validated microclimate or ENVI-met models. | [`backend/app/engine.py`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/backend/app/engine.py#L4-L46), [`frontend/src/components/WhatIfSimulator.tsx`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/frontend/src/components/WhatIfSimulator.tsx) |
| **Budget optimisation** | **IMPLEMENTED** | Full Integer Linear Program solved with **Google OR-Tools CP-SAT** (`cp_model.CpModel`) across valid wards, respecting integer capacity limits, whole-lakh budget ceiling, `2.0 °C` ward cooling cap, and optional equity risk-weighting (`1 + risk/100`). Returns `OPTIMAL` in ~33–120 ms on 200 wards. | [`backend/app/engine.py`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/backend/app/engine.py#L47-L71), [`frontend/src/components/CoolingOptimizer.tsx`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/frontend/src/components/CoolingOptimizer.tsx) |
| **Dashboard** | **IMPLEMENTED** | Complete 5-module React + Leaflet + SVG analytics UI (`Heat Explorer`, `City Analytics`, `What-If Simulator`, `Cooling Optimizer`, `Data & Methodology`), mode switcher (`demo` vs `observed`), CSV & PDF exports, and responsive navigation. | [`frontend/src/App.tsx`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/frontend/src/App.tsx), [`frontend/src/components/*`](file:///c:/Users/yuvan/Downloads/Urban_Heat_Intelligence_Chennai_MVP/urban-heat/frontend/src/components) |
| **Agentic AI** | **NOT FOUND** | Zero LLM calls, tool-calling loops, agent frameworks, memory stores, or autonomous planning/replanning exist anywhere in the codebase. Recommendations are deterministic `effect / cost` sorting; optimization is deterministic CP-SAT. | Verified across `backend/`, `frontend/`, `scripts/` |

---

## 4. Data & Scientific Methodology Audit

### 4.1 Datasets & Provenance
1. **Chennai Ward Boundaries (`data/wards-source.geojson`):**
   - **Source:** DataMeet Municipal Spatial Data (`Chennai/Wards.geojson`, CC BY 4.0).
   - **Filtering & CRS:** 201 raw features; `Ward_No = 0` (St. Thomas Mount) is excluded, leaving **200 wards (`1–200`)** across **15 zones**. Validity-repaired with Shapely `make_valid()`, area computed in **UTM Zone 44N (`EPSG:32644`)**, simplified at `0.00004°` (`EPSG:4326`) for GeoJSON serving. Current GCC ward boundary delineation is unverified.
2. **Satellite Imagery (`data/satellite/*.tif`, `data/observed.json`):**
   - **Source:** USGS Landsat 8 Collection 2 Level-2 (`LC08_L2SP_142051_20250315_02_T1`) via Microsoft Planetary Computer STAC.
   - **Temporal Coverage:** **Single historical snapshot** acquired **2025-03-15** (`0.55%` whole-scene cloud cover). Not real-time weather and not a multi-year trend.
   - **Spatial Resolution:** 30 m grid in Collection 2 Level-2 GeoTIFFs (`ST_B10` thermal infrared has ~100 m native sensor resolution resampled to 30 m by USGS). Cannot resolve individual rooftops.
   - **Sentinel-2 & DEM:** **Not used** anywhere in the repository.
3. **Population (`data/data.py`):**
   - **Default:** Synthetic (`area_km2 * uniform(12000, 26000)`), totaling `8,089,868` (`7,384,261` in wards `>= 38 °C`). Must not be cited as Census data unless replaced via CSV import.

### 4.2 LST vs. Pedestrian Air Temperature (Critical Scientific Distinction)
- Landsat `ST_B10` measures **radiometric Land Surface Temperature (LST)** — the skin temperature of rooftops, asphalt, and tree canopies at satellite overpass (~10:37 AM IST).
- LST is **not** 2-meter ambient/pedestrian air temperature or wet-bulb heat stress. Surface temperatures in urban sun regularly exceed air temperature by 5–15 °C.

### 4.3 Empirical Verification of Numerical Claims

| Claim | Verified Actual Value | Real vs. Synthetic | Safe for Hackathon Judges? |
|---|---|---|---|
| **26–44.5 °C temperature range** | Observed: **36.63–45.02 °C** (mean **40.41 °C**); Demo: **34.07–40.61 °C** | Measured (Landsat 8, 2025-03-15) | **No — replace** with **36.6–45.0 °C** (observed ward means). |
| **3.5–5.2 °C inland/coastal diff** | Zonal means: **Adyar 38.88 °C** (coolest) to **Royapuram 42.09 °C** (hottest) = **3.21 °C** spread. Coastal North zones (Royapuram, Tondiarpet) are *hottest*. | Measured (Landsat 8) | **No — replace** with **3.2 °C zonal spread (38.9–42.1 °C)** and **8.4 °C ward spread**. |
| **NDVI–LST correlation of -0.72** | Observed Pearson **r = -0.3133 (`-0.31`)**; Demo **r = -0.5421** | Calculated (`np.corrcoef` over 200 wards) | **No — replace** with **r = -0.31** (observed) or state "inverse correlation". |
| **Optimizer < 450 ms (200 wards)** | **119.4 ms** (`₹100L`), **33.3 ms** (`₹500L`), status `OPTIMAL` | Calculated (live `perf_counter()` benchmark) | **Yes** (~33–120 ms typical; 10s solver limit). |
| **200 wards & 15 zones** | **200 wards (`1–200`)**, **15 zones** | Measured from `wards-source.geojson` | **Yes** (note DataMeet historical source). |
| **Population density data** | **8,089,868** total (`12k–26k/km²` seeded proxy) | **Synthetic / Simulated** | **Only if explicitly labeled as a synthetic proxy** (with CSV import supported). |

---

## 5. Algorithms & Mathematical Formulations

1. **Composite Heat-Risk Index (`backend/app/engine.py:risk`):**
   $$\text{Risk} = 100 \times \left[ 0.65 \cdot \text{clip}\left(\frac{\text{LST}-28}{18}, 0, 1\right) + 0.20 \cdot \text{clip}\left(1 - \frac{\text{NDVI}+0.1}{0.8}, 0, 1\right) + 0.15 \cdot \text{clip}\left(\frac{\text{NDBI}+0.3}{0.8}, 0, 1\right) \right]$$
2. **Rule-Based Recommendations (`engine.py:recommendations`):**
   Ranks `trees`, `roofs`, `parks`, `corridors` descending by `effect(p, kind) / cost_lakh`. Deterministic heuristic; no ML inference.
3. **K-Means Spatial Clustering (`main.py:clusters`):**
   Standardizes `[lst, ndvi, ndbi]` with `StandardScaler()`, fits `KMeans(n_clusters=3, random_state=42, n_init=10)`. Descriptive only; frontend label mapping (`0/1/2`) is currently misaligned with unsorted backend cluster IDs.
4. **What-If Cooling Simulation (`engine.py:simulate`):**
   - Per-unit ward effect: $\Delta_{w,k} = \text{base}_k \times \max(0.2, \text{suitability}_{w,k}) / \max(0.5, \text{area}_w)$, where $\text{suitability} = 1 - \text{NDVI}_w$ (greening) or $0.6 + \text{NDBI}_w$ (cool roofs).
   - Ward cooling: $\Delta_w = \min\left(2.0, \sum_k n_{w,k}\Delta_{w,k}\right)$.
   - **Nature of model:** Heuristic linear-additive approximation with planning coefficients (`₹6L/0.16°C`, `₹8L/0.20°C`, `₹18L/0.28°C`, `₹12L/0.22°C`), **not** a radiative transfer or CFD microclimate model.
5. **OR-Tools CP-SAT Optimization (`engine.py:optimize`):**
   - Decision variables: $n_{w,k} \in \mathbb{Z} \cap [0, \text{capacity}(w, k)]$.
   - Objective: $\max \sum_{w,k} \text{round}\big(\Delta_{w,k} \cdot \text{pop}_w \cdot \text{weight}_w \cdot 100\big)\, n_{w,k}$, where $\text{weight}_w = 1 + \text{Risk}_w/100$ if `equity=True` else `1`.
   - Constraints: $\sum_{w,k} \text{cost}_k\, n_{w,k} \le \lfloor B \rfloor$ and $\sum_k \text{round}(\Delta_{w,k} \cdot 10^5)\, n_{w,k} \le 200{,}000$ ($2.0^\circ\text{C}$ cap).

---

## 6. Agentic AI Readiness Audit (Against GENISYS Requirements)

**Verdict:** **NIZHAL is NOT currently an Agentic AI system.** It is a deterministic, human-driven geospatial analytics and OR-Tools decision-support web application.

| GENISYS Requirement | Current Status in NIZHAL | Evidence / Gap |
|---|---|---|
| **Reasoning** | **Not Implemented** | No LLM or symbolic reasoning engine; risk & recommendations use fixed arithmetic formulas (`engine.py`). |
| **Planning** | **Deterministic Only** | `optimize()` solves a single-shot CP-SAT ILP from explicit user inputs; no goal decomposition or multi-stage planning. |
| **Tool calling** | **Not Implemented** | REST endpoints are invoked directly by React UI (`api.ts`), not by an LLM/agent tool router. |
| **Multi-step execution** | **Manual Only** | Users manually step from Explorer → Simulator → Optimizer → PDF export; no autonomous workflow runner. |
| **Agent coordination** | **Not Implemented** | Single FastAPI process; no multi-agent messaging, roles, or orchestrator. |
| **Context and memory** | **Static Scenario DB Only** | `scenarios` table stores saved JSON allocations; no conversational, episodic, or vector memory. |
| **Outcome validation** | **Schema & Bounds Only** | Pydantic + `simulate()` validate ranges/capacities; no post-action evaluation against real outcomes or external feedback. |
| **Autonomous replanning** | **Not Implemented** | No failure recovery loop or dynamic re-optimization when constraints/data change autonomously. |
| **Human approval** | **Implicit UI Control** | Every action requires a human button click; no agent-proposed human-in-the-loop approval gate. |
| **Error handling** | **Implemented (HTTP)** | FastAPI `HTTPException` (`400`, `404`, `413`, `422`) and React error/toast banners handle request failures cleanly. |
