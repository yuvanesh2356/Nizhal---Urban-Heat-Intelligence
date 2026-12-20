# NIZHAL (நிழல்) – Urban Heat Intelligence & Cooling Optimization Platform
# Complete User Guide & Operational Manual

**Platform Territory:** Greater Chennai Corporation (GCC), Tamil Nadu, India  
**Platform Name:** NIZHAL (நிழல் — Tamil for *Shadow*)  
**Tagline:** Intelligent Urban Heat Monitoring & Cooling Solutions  
**Target Audience:** Municipal Administrators, Urban Resilience Planners, GCC Engineers, Environmental Researchers, Policy Evaluators  
**Version:** 2.0 (Production Release)  

---

## 1. Introduction

### 1.1 What is NIZHAL?
**NIZHAL (நிழல்)** is an open-source, mathematically rigorous urban heat intelligence and cooling decision-support platform engineered specifically for the Greater Chennai Corporation (GCC). The name *Nizhal* means "Shadow" or "Shade" in Tamil, representing the project's core mission of mitigating extreme urban heat through shade, greening, and cooling interventions. It transforms high-resolution Earth observation satellite data into actionable, budget-constrained cooling investment blueprints across all 200 administrative wards of Chennai.

### 1.2 What Problem Does NIZHAL Solve?
Coastal megacities like Chennai face an escalating crisis of microclimate heating known as the **Urban Heat Island (UHI) effect**. In dense urban environments, concrete buildings, asphalt roadways, industrial corridors, and sparse tree canopies absorb and trap solar irradiance, driving localized surface temperatures 8°C to 12°C higher than surrounding rural or vegetated areas. When compounded by tropical relative humidity (often 70%–85%), the resulting wet-bulb and "feels-like" heat index routinely breaches dangerous levels (45°C–52°C), threatening public health, manual laborers, and energy grids.

City administrations face critical operational bottlenecks:
1. **The Spatial Resolution Gap:** Conventional point-source weather stations (e.g., Nungambakkam, Meenambakkam) report ambient air temperatures across broad regions but cannot pinpoint which specific street canyons or wards act as severe localized heat traps.
2. **Ad-Hoc, Unoptimized Greening:** Tree planting and park renovations are frequently conducted where land is easily available rather than where thermal distress and vulnerable population density are concentrated.
3. **Finite Municipal Budgets:** Municipalities operate under strict fiscal constraints. City commissioners cannot execute blanket interventions everywhere; they require mathematical optimization to maximize cooling return on investment (ROI) per rupee spent.
4. **Opaque "Black-Box" AI Models:** Commercial solutions often propose proprietary predictive models that municipal engineers cannot audit or justify to city councils. NIZHAL provides complete transparency: every formula, constraint, and satellite observation is open, verifiable, and explainable.

### 1.3 Who Can Use NIZHAL?
- **Municipal Commissioners & City Leadership:** Allocate annual municipal capital expenditure (CapEx) to high-yield heat mitigation projects.
- **Urban Planners & GCC Special Projects:** Design targeted cooling packages combining trees, reflective cool roofs, pocket parks, and green corridors.
- **Disaster Management Authorities (TNSDMA):** Identify heatwave vulnerability hotspots and deploy targeted emergency relief.
- **Environmental Researchers & Civil Society:** Audit open spatial datasets, export ward-level GIS metrics, and analyze canopy deficits.

### 1.4 Major Platform Capabilities
- **Calibrated Earth Observation:** Processes clipped USGS Landsat 8/9 Collection 2 Level-2 thermal infrared imagery (ST_B10) and surface reflectance bands (Red, NIR, SWIR).
- **Automated Cloud & QA Filtering:** Applies pixel-level bitmask filtering (QA_PIXEL and QA_RADSAT) to eliminate cloud, cirrus, cloud shadow, and radiometric saturation distortions.
- **Multicriteria Heat-Risk Indexing:** Synthesizes Land Surface Temperature (65%), Vegetation Deficit (20%), and Built-Up Density (15%) into a 0–100 planning score.
- **What-If Intervention Simulation:** Models the cooling impacts, capacity constraints, and capital costs of 4 urban cooling typologies.
- **Constrained Optimization via Google OR-Tools:** Formulates and solves integer linear programming (ILP) models to optimize municipal budgets under physical diminishing returns.
- **Interoperable Data Management:** Supports custom Landsat ZIP and population CSV ingestion, alongside automated CSV and executive PDF report generation.

---

## 2. Dashboard Overview & Navigation System

### 2.1 Interface Layout
The NIZHAL interface is structured around a GIS intelligence layout:
1. **Left Navigation Sidebar:** Houses the NIZHAL (நிழல்) brand, geographical scope indicator, navigation links to all five modules, a quick "Decision Support" action card, and product metadata.
2. **Top Header Bar:** Contains breadcrumbs, active module titles, the **Data Mode Selector** (`Demo Scenario` vs. `Landsat 8 Observed`), the **How It Works** guide modal trigger, and the **Export Plan PDF** button.
3. **Summary KPI Cards Row:** Four persistent metric cards summarizing citywide environmental and human exposure benchmarks.
4. **Data Lineage Strip:** Contextual banner indicating active dataset provenance (observed USGS scene date or synthetic demonstration mode).
5. **Main Dynamic Viewport:** Renders the active module (Map Canvas, Analytics Visualizations, Simulation Studio, Optimizer Workbench, or Methodology Documentation).

### 2.2 Global KPI Metrics Explained
Located at the top of the viewport, these four cards provide an immediate diagnostic snapshot of Chennai's urban thermal environment:

| KPI Metric Card | Technical Definition | Unit | Why It Matters to Administrators |
|---|---|---|---|
| **Mean Surface Temp (LST)** | Area-weighted average of Land Surface Temperature across all valid wards. | **°C** | Measures the baseline physical heat retained by Chennai's pavements and rooftops during peak solar hours. |
| **High-Risk Wards** | Total count of administrative wards with a composite Heat-Risk Score $\ge 65 / 100$. | **Count / 200** | Identifies critical priority zones requiring immediate municipal intervention. |
| **Exposed Population** | Sum of residents in wards whose mean LST reaches or exceeds 38.0°C. | **Lakh (100k)** | Quantifies human exposure to extreme thermal distress, guiding public health heat-action plans. |
| **Mean Vegetation Index** | Area-weighted Normalized Difference Vegetation Index (NDVI) across valid wards. | **NDVI (−1 to +1)** | Diagnostic of the city's green lung capacity; values below 0.20 flag acute urban canopy deficits. |

### 2.3 Data Mode Selector: Demo vs. Observed
In the top right of the header, users can toggle between two operational modes:
- **`Demo Scenario` Mode:** Employs a deterministic, seeded synthetic baseline across real ward polygons. Ideal for offline demonstrations, training, and testing scenarios without requiring satellite bandwidth.
- **`Landsat 8 Observed` Mode:** Loads real satellite observations from USGS Landsat 8 (Scene ID: `LC08_L2SP_142051_20250315_02_T1`, acquired March 15, 2025). Displays actual radiometric surface temperatures, spectral vegetation, and built-up indices.

---

## 3. Module-by-Module User Instructions

---

### Module 1: Chennai Heat Explorer

#### Purpose
The **Heat Explorer** is the primary GIS spatial diagnostic tool. It allows users to visualize ward-level variations, inspect physical surface properties, toggle environmental layers, and review explainable cooling recommendations.

#### Step-by-Step Instructions:
1. **Navigating the GIS Map:**
   - **Pan & Zoom:** Click and drag the map canvas to pan. Use the mouse scroll wheel or the zoom buttons (`+` / `−`) at the bottom-right to adjust zoom.
   - **Fit Bounds Button:** Click the crosshair icon (`LocateFixed`) in the top-right corner of the map to instantly re-center and fit the entire 200-ward boundary of Chennai.
   - **Basemap Style Switcher:** Click the basemap dropdown in the top-right corner to toggle between:
     - *Carto Positron:* High-contrast minimalist greyscale basemap (best for viewing heat choropleths).
     - *OpenStreetMap Standard:* Standard vector street map showing neighborhoods, arterial roads, and railway networks.
     - *Esri Satellite Imagery:* Aerial satellite photography allowing inspection of actual building roofs and tree canopies.
2. **Switching Choropleth Layers:**
   Use the segmented layer toolbar above the map to toggle between 5 spatial layers:
   - **`Surface Heat (LST)`:** Color-codes wards from yellow (28°C) to deep crimson (46°C+). Highlights thermal traps.
   - **`Vegetation (NDVI)`:** Color-codes canopy density from pale beige (−0.1) to deep forest green (+0.7).
   - **`Built-Up (NDBI)`:** Visualizes impervious concrete and rooftop intensity (−0.3 to +0.5).
   - **`Heat-Risk Score`:** Composite vulnerability score (0 to 100) combining thermal intensity, canopy deficit, and built fabric.
   - **`Population Exposure`:** Density proxy illustrating resident distribution.
3. **Selecting and Inspecting Wards:**
   - Click on any ward polygon directly on the map, or select a ward from the prioritized table below the map.
   - The selected ward is highlighted with a bold dark-emerald boundary.
   - The **Ward Inspector Scorecard** (right-hand panel) immediately updates to display:
     - *Ward Number & Zone:* e.g., "Ward 119 · Teynampet Zone".
     - *Physical Area:* Expressed in square kilometers (calculated via UTM Zone 44N projection).
     - *Land Surface Temperature:* Prominent readout in °C with contextual thermal classification.
     - *Sub-Metrics Grid:* NDVI value, NDBI value, ward population proxy, and composite risk score.
     - *Top Recommended Intervention:* An explainable, rule-based recommendation detailing why a specific cooling typology is prioritized for this ward.
4. **Using the Prioritized Wards Table:**
   - Below the map, use the **Search Bar** to filter wards by number (e.g. `119`) or zone name (e.g. `Royapuram`, `Adyar`).
   - Use the **Risk Filter Pills** (`All`, `High`, `Elevated`, `Moderate`) to isolate wards matching specific risk tiers.
   - Click **Inspect** on any row to immediately center the map on that ward and populate the scorecard.

#### Practical Example: Inspecting an Elevated-Risk Ward (Ward 119 - Teynampet)
1. Open the Heat Explorer and select `Surface Heat (LST)`.
2. Locate central Chennai or type `119` into the search box below the map. Click on **Ward 119**.
3. **Observation:** The Ward Inspector shows a high LST of **41.09°C** and an NDVI of **0.323**.
4. The Risk Badge flags the ward as **Elevated** (Score: 61.7/100).
5. **Recommendation:** NIZHAL recommends *Cool Roof Coatings* as priority rank #1 due to the dense concentration of residential roofs and high built-up index (NDBI: +0.22).
6. Click **"Simulate Interventions in Ward 119"** to transition directly into the What-If Simulator with Ward 119 pre-selected.

---

### Module 2: City-Wide Heat Analytics

#### Purpose
Transforms granular ward data into macro-level policy intelligence. Enables city administrators to identify structural environmental relationships, compare administrative zones, and evaluate clustering typologies.

#### Analytical Sections Explained:
1. **Surface Temperature Distribution Histogram:**
   - Bins Chennai's wards into 5 discrete temperature intervals: `<32°C`, `32–35°C`, `35–38°C`, `38–41°C`, and `≥41°C`.
   - Hover over any bar to view the exact number and percentage of wards in that thermal category.
   - **Policy Insight:** A prominent red marker indicates the 38°C threshold. Administrators can immediately observe that 61 wards exceed this critical level, establishing the scale of emergency heat mitigation required.
2. **Vegetation (NDVI) vs. Surface Heat (LST) Scatter Plot:**
   - Plots every valid ward on a Cartesian plane (X-axis: NDVI from −0.1 to 0.7; Y-axis: LST from 28°C to 46°C).
   - Demonstrates the empirical negative correlation: wards with NDVI < 0.20 consistently exhibit surface temperatures above 40°C.
   - Hover over any point to inspect the specific ward name, zone, LST, and NDVI. Click a point to select the ward globally.
3. **Four-Question Analytical Interpretation Cards:**
   Positioned under every chart, these structured cards answer:
   - *1. What is being measured?* (Physical variables and spatial scope).
   - *2. Why is it important?* (Public health, microclimate comfort, and building energy demand).
   - *3. What does the result indicate?* (Key empirical finding for Chennai).
   - *4. What decision can be made from it?* (Direct municipal policy or budget action).
4. **Administrative Zone Profiles Table:**
   - Aggregates ward statistics into Chennai's 15 Corporation Zones (e.g., Tondiarpet, Royapuram, Thiru-Vi-Ka Nagar, Anna Nagar, Teynampet, Kodambakkam, Adyar, Perungudi, Sholinganallur).
   - Displays Mean LST, Mean NDVI, Mean NDBI, Total Population, High-Risk Ward Count, and Exposed Population (>38°C).
   - Sortable columns allow administrators to rank zones by exposed population to allocate zonal greening grants.
5. **Unsupervised K-Means Ward Clustering:**
   - Click **"Run K-Means Clustering"** to execute Scikit-Learn's K-Means algorithm ($k=3$) on standardized LST, NDVI, and NDBI.
   - Classifies wards into three objective spatial typologies:
     - *Cluster 1 (Thermal Hotspots):* Severe surface heat, minimal canopy, dense concrete/asphalt.
     - *Cluster 2 (Moderate Urban):* Average thermal profiles, mixed residential fabric.
     - *Cluster 3 (Vegetated / Coastal Buffers):* High tree cover or coastal maritime moderation.

---

### Module 3: What-If Intervention Simulator

#### Purpose
An interactive scenario sandbox where municipal planners configure, simulate, and compare targeted urban cooling interventions for any Chennai ward.

#### The 4 Scalable Urban Cooling Interventions:
1. **Tree Plantation:**
   - *Standard Unit:* 100 native saplings (Neem, Pongamia, Indian Beech).
   - *Unit Cost:* ₹6.0 Lakh | *Base Effect:* 0.16°C | *Maturity Timeline:* 5 years.
   - *Mechanisms:* Shading of asphalt, interception of solar radiation, and evapotranspirative cooling.
2. **Cool Roof Coatings:**
   - *Standard Unit:* 1,000 m² high-albedo elastomeric coating / membrane.
   - *Unit Cost:* ₹8.0 Lakh | *Base Effect:* 0.20°C | *Maturity Timeline:* 1 year (immediate benefit).
   - *Mechanisms:* Reflects incident solar irradiance (Solar Reflectance Index $\ge 78$), preventing heat transfer into buildings.
3. **Pocket Parks & Micro-Greens:**
   - *Standard Unit:* 1,000 m² community park combining trees, shrubs, and permeable pavers.
   - *Unit Cost:* ₹18.0 Lakh | *Base Effect:* 0.28°C | *Maturity Timeline:* 3 years.
   - *Mechanisms:* Creates dense vegetative micro-oases that lower neighborhood ambient temperature.
4. **Green Shaded Corridors:**
   - *Standard Unit:* 500 m roadside shaded pedestrian / cyclist corridor.
   - *Unit Cost:* ₹12.0 Lakh | *Base Effect:* 0.22°C | *Maturity Timeline:* 5 years.
   - *Mechanisms:* Linear tree canopy along high-traffic pedestrian transit routes.

#### Step-by-Step Simulation Workflow:
1. **Select Target Ward:** Use the dropdown menu to select a ward (e.g. Ward 119). Baseline temperature, vegetation index, population, and risk score populate immediately.
2. **Adjust Intervention Quantities:**
   - Use the interactive sliders or range controls to assign units for Trees, Roofs, Parks, and Corridors.
   - *Capacity Indicators:* NIZHAL dynamically bounds each intervention to the ward's physical capacity (based on ward area and built density proxy).
   - The subtotal investment in **₹ Lakh** updates in real time.
3. **Execute Simulation:**
   - Click **"Simulate & Add to Scenario"**.
   - NIZHAL calls the `/api/simulate` endpoint, computing area-adjusted cooling:
     $$\Delta \text{LST}_w = \min\left(2.0^\circ\text{C}, \sum_k \text{Units}_{w,k} \times \text{CoolingPerUnit}_{w,k}\right)$$
4. **Review Scenario Impact:**
   - *City Population-Weighted Cooling:* The aggregate citywide temperature drop weighted by population exposure.
   - *Total Investment:* Cumulative CapEx across all configured wards in the plan.
   - *Population in Plan Wards:* Total residents residing in the treated wards.
   - *Ward Allocation List:* Displays before/after LST, cooling reduction (Δ°C), and cost for each ward.
5. **Managing & Persisting Scenarios:**
   - Enter a scenario name (e.g., "North Chennai Summer Pilot") and click **"Save"**. The scenario is stored persistently in the database (`scenarios.db`).
   - Use the **Saved Scenarios** list to reload previous scenarios with a single click, or click the trash icon to delete outdated plans.

---

### Module 4: Cooling Optimizer

#### Purpose
Eliminates guesswork in capital budgeting. Solves the municipal resource allocation problem mathematically using **Google OR-Tools CP-SAT**, finding the provably optimal distribution of cooling interventions under a finite municipal budget.

#### Step-by-Step Optimization Workflow:
1. **Define Investment Budget:**
   - Enter an available budget in **₹ Lakh** (e.g. `100` for ₹1 Crore).
   - Or click one of the quick preset buttons: `₹25L`, `₹50L`, `₹100L`, `₹250L`, `₹500L`, `₹1000L`.
2. **Select Planning Scope:**
   - *Entire City:* Allocates funds across all 200 Chennai administrative wards to maximize citywide cooling.
   - *Selected Ward Only:* Restricts the solver to finding the optimal intervention mix for a single chosen ward.
3. **Select Eligible Interventions:**
   - Check or uncheck intervention typologies (e.g., enable only Cool Roofs and Trees if municipal land for pocket parks is unavailable).
4. **Toggle Equity Prioritization:**
   - Check **"Prioritize Higher-Risk Wards (Equity Weight)"**.
   - When enabled, the solver multiplies benefits by $(1 + \text{Risk}_w / 100)$, directing investments into socially and thermally vulnerable wards.
5. **Run the Optimizer:**
   - Click **"Solve Optimal Cooling Allocation"**.
   - Within 1–2 seconds, the Google OR-Tools CP-SAT solver computes the integer optimal allocation.
6. **Interpret the Results:**
   - *Solver Status Badge:* Confirms mathematical optimality (`OPTIMAL`) or certified feasible bound (`FEASIBLE`).
   - *Budget Utilization:* Shows total allocated funds, unspent budget (due to discrete unit costs), and utilization percentage.
   - *Wards Benefited:* Number of wards receiving capital allocations and total exposed residents protected.
   - *City Population-Weighted Cooling:* Aggregate modeled reduction achieved across Chennai.
   - *Ward Allocation Table:* Lists every ward selected by the solver, unit quantities per intervention, ward expenditure, modeled Δ°C, and risk reduction (Risk Before → Risk After).
   - *Explainable Solver Reasoning:* Plain-English breakdown explaining why specific interventions were chosen (e.g. prioritizing cool roofs in dense wards where cooling per rupee is highest).
7. **Transfer to Simulator:**
   - Click **"Open in What-If Simulator"** to load the optimizer's allocation directly into the Simulator for manual inspection and scenario saving.

---

### Module 5: Data & Methodology

#### Purpose
Provides full auditability and transparency for government officials, academic researchers, and technical evaluators.

#### Key Content & Tools:
1. **Data Inventory Table:**
   - Explicitly classifies every platform dataset as **Real Vector GIS**, **Real Observation**, **Derived**, **Exposure Proxy**, or **Planning Benchmark**.
   - Lists data sources, sensor names, spatial resolutions, acquisition timestamps, and open licenses (CC BY 4.0, USGS Public Domain).
2. **Scientific Concepts & Formulas:**
   - **Land Surface Temperature (LST):** Explains Landsat 8 TIRS Band 10 radiometric conversion ($LST = DN \times 0.00341802 + 149 - 273.15^\circ\text{C}$). Explains why skin temperature differs from 2m ambient air temperature.
   - **NDVI & NDBI:** Formulates spectral reflectance ratios using Red (Band 4), NIR (Band 5), and SWIR (Band 6).
   - **Heat-Risk Composite Index:** Formulates the multicriteria equation ($65\% \text{ LST} + 20\% \text{ Veg Deficit} + 15\% \text{ Built-Up}$).
3. **Custom Data Ingestion Pipelines:**
   - **Import Landsat 8/9 ZIP Bundle:** Upload unscaled, clipped GeoTIFF bands (`ST_B10.tif`, `SR_B4.tif`, `SR_B5.tif`, `SR_B6.tif`, `QA_PIXEL.tif`, `QA_RADSAT.tif`, `metadata.json`). The backend performs QA bitmask filtering and recomputes zonal statistics for all 200 wards atomically.
   - **Import Verified Population CSV:** Upload municipal census totals matching ward IDs 1–200 (`ward_id,population`) with official source attribution.
4. **Data Exports:**
   - **Download 200-Ward Dataset (CSV):** Downloads a complete CSV containing ward IDs, names, zones, areas, LST, NDVI, NDBI, risk scores, and population proxies.
   - **Download Scenario Executive Briefing (PDF):** Generates a publication-quality PDF executive report detailing scenario costs, modeled cooling, ward allocations, and data provenance.
5. **Scientific Disclosures & Limitations:**
   - Explicitly notes single-date snapshot characteristics, native 100m thermal resolution, and planning benchmark assumptions.

---

## 4. Complete Demonstration Workflow (8–12 Minutes)

Use this structured walkthrough for presentations, municipal council briefings, and technical evaluations:

```
[ Step 1: Context & Problem ] ──> [ Step 2: Heat Explorer GIS ] ──> [ Step 3: Ward 119 Inspection ]
                                                                             │
                                                                             ▼
[ Step 6: OR-Tools Optimizer ] <── [ Step 5: What-If Simulator ] <── [ Step 4: City Analytics ]
              │
              ▼
[ Step 7: Data & Ingestion ] ──> [ Step 8: PDF Executive Export ]
```

| Step & Timestamp | Action to Perform | What to Show on Screen | What to Explain to the Audience |
|---|---|---|---|
| **Step 1: Introduction**<br>*(0:00 – 1:00)* | Open `http://localhost:8000`. | Dashboard home with 4 KPI cards and Data Lineage strip. | "Welcome to NIZHAL (நிழல்), an urban heat intelligence and cooling optimization platform built for the Greater Chennai Corporation. The name Nizhal means 'Shadow' in Tamil. Chennai's summer temperatures exceed 42°C with dangerous humidity. NIZHAL solves this by turning raw USGS satellite data into mathematically optimized cooling investment plans." |
| **Step 2: Heat Explorer**<br>*(1:00 – 2:30)* | Click **Heat Explorer**. Toggle basemap to `Carto Positron`. Switch layers: `LST` $\rightarrow$ `NDVI` $\rightarrow$ `Heat-Risk`. | Interactive 200-ward Chennai choropleth map. Zoom and pan. | "Notice all 200 Chennai administrative ward boundaries from DataMeet. We are currently looking at actual Landsat 8 thermal observations from March 15, 2025. Switching from LST to NDVI clearly reveals the severe green canopy deficit across North and Central Chennai." |
| **Step 3: Ward Inspector**<br>*(2:30 – 3:45)* | Type `119` into the search box. Click **Ward 119**. | Scorecard displays Ward 119 in Teynampet: 41.09°C LST, 0.323 NDVI, Risk: 61.7/100 (Elevated). | "Inspecting Ward 119: baseline radiometric temperature is 41.09°C. NIZHAL identifies it as Elevated risk and automatically generates an explainable recommendation." |
| **Step 4: City Analytics**<br>*(3:45 – 5:15)* | Navigate to **City Analytics**. | LST distribution histogram, NDVI vs. LST scatter plot, and Zone table. | "In City Analytics, the histogram reveals that 61 wards cross the critical 38°C danger threshold. The scatter plot provides empirical proof of the inverse correlation between tree canopy and surface temperature. Note our 4-question breakdown card under every chart guiding municipal decisions." |
| **Step 5: What-If Simulator**<br>*(5:15 – 7:00)* | Navigate to **What-If Simulator**. Select Ward 119. Assign 4 units Cool Roofs, 3 units Trees. Click **Simulate**. | Live cost (₹50 Lakh), modeled cooling (−0.68°C), and risk reduction. Click **Save Scenario**. | "Now we enter the What-If Simulator. We assign 4 units of cool roofs and 3 units of native trees to Ward 119. NIZHAL models the physical cooling effect (-0.68°C) within capacity bounds and allows saving the scenario directly to the persistent database." |
| **Step 6: Cooling Optimizer**<br>*(7:00 – 8:45)* | Navigate to **Cooling Optimizer**. Set budget to ₹100 Lakh. Enable Equity Priority. Click **Solve**. | Solver returns `OPTIMAL`. Allocation table populates with 14 units across 4 priority wards. | "Municipal budgets are finite. If the Commissioner grants ₹100 Lakh, where should every rupee go? We run Google OR-Tools CP-SAT. Within 1 second, it proves the mathematically optimal allocation, maximizing population cooling relief while prioritizing vulnerable wards." |
| **Step 7: Data & Methodology**<br>*(8:45 – 10:00)* | Navigate to **Data & Methodology**. | Data inventory table, scientific formulas, and ZIP/CSV uploaders. | "NIZHAL rejects black-box AI claims. In Data & Methodology, we provide complete provenance: USGS Landsat equations, QA bitmasks, and open CSV/ZIP ingestion pipelines allowing GCC to upload verified census or drone datasets." |
| **Step 8: Executive Report Export**<br>*(10:00 – 11:00)* | Click **Export Plan PDF** in the top header. Open downloaded PDF. | Publication-quality PDF briefing containing costs, cooling metrics, and ward allocations. | "Finally, with one click, administrators export an executive PDF briefing containing the optimized investment blueprint ready for municipal council approval. That is NIZHAL: from spaceborne thermal intelligence to measurable urban cooling." |

---

## 5. Frequently Asked Questions (FAQ)

### Q1: Where does the satellite data originate?
**Answer:** NIZHAL uses authentic **USGS Landsat 8/9 Collection 2 Level-2 Science Products** accessed via the Microsoft Planetary Computer STAC catalog. The default observed scene is `LC08_L2SP_142051_20250315_02_T1`, acquired on March 15, 2025 at 10:37 AM IST under exceptionally clear atmospheric conditions (0.55% cloud cover).

### Q2: Is this real-time ambient air temperature?
**Answer:** No. Satellites measure **Land Surface Temperature (LST)**—the radiometric skin temperature of rooftops, asphalt roads, and tree foliage. On sunny afternoons, LST can reach 45°C–55°C, while ambient air temperature (measured 2m above ground) is typically 34°C–38°C. LST is critical because it identifies the radiative heat traps that warm the surrounding air and cause thermal distress.

### Q3: How is the Heat-Risk Priority Index calculated?
**Answer:** NIZHAL utilizes an explainable multi-criteria formula anchored against physical environmental bounds:
$$\text{Risk} = 100 \times \left( 0.65 \times \text{LST}_{\text{norm}} + 0.20 \times \text{VegDeficit}_{\text{norm}} + 0.15 \times \text{Built}_{\text{norm}} \right)$$
Fixed anchors: LST 28°C–46°C, NDVI −0.1 to 0.7, NDBI −0.3 to 0.5. Scores $\ge 65$ represent High Risk; $45–64$ Elevated; $<45$ Moderate.

### Q4: Are population figures verified or simulated?
**Answer:** The default baseline utilizes a seeded, deterministic synthetic density proxy (12,000–26,000 residents per $\text{km}^2$) multiplied by real ward area. It is clearly labeled as a synthetic proxy, not official Census data. Municipal authorities can upload verified Census ward totals at any time via the **Import Population CSV** tool.

### Q5: Does NIZHAL require paid external API keys?
**Answer:** No. NIZHAL is designed to run 100% free of paid API keys. Base maps utilize open vector and raster tiles from **OpenStreetMap**, **CARTO**, and **Esri World Imagery**. All GIS processing, optimization, and reporting execute locally on the backend.

### Q6: How does the Google OR-Tools Optimizer work?
**Answer:** NIZHAL formulates cooling allocation as an **Integer Linear Program (ILP)** solved using the **Google OR-Tools CP-SAT** engine. It maximizes total population-weighted cooling subject to budget ceilings, ward capacity limits, and a physical 2.0°C diminishing returns ceiling per ward.

### Q7: Are the simulated cooling reductions guaranteed?
**Answer:** No. NIZHAL presents modeled planning estimates based on published microclimate literature, not guaranteed air-temperature forecasts. Real-world cooling depends on local building heights, sea breeze penetration, wind corridors, tree species survival, and maintenance.

### Q8: Can city officials upload their own satellite or drone datasets?
**Answer:** Yes. Municipal authorities can upload custom Landsat 8/9 Collection 2 Level-2 ZIP bundles containing the 6 standardized GeoTIFF bands (`ST_B10`, `SR_B4`, `SR_B5`, `SR_B6`, `QA_PIXEL`, `QA_RADSAT`) and `metadata.json`. The platform validates grids and recalculates zonal statistics atomically.

### Q9: How are ward boundaries defined?
**Answer:** Boundaries represent the 200 administrative wards of Greater Chennai Corporation sourced from the **DataMeet Municipal Spatial Data** repository under CC BY 4.0. Areas were computed using UTM Zone 44N (EPSG:32644) projections.

### Q10: What are the primary limitations of the platform?
**Answer:**
1. *Single-Date Snapshot:* The default scene represents late-morning pre-monsoon summer conditions; diurnal fluctuations are not captured in a single overpass.
2. *Spatial Resolution:* Landsat 8 thermal infrared has a native resolution of 100m (resampled to 30m by USGS); it identifies neighborhood-scale thermal signatures rather than single residential roofs.
3. *Capital Costs:* Intervention costs (₹6L–₹18L) are municipal planning benchmarks and exclude site-specific land acquisition or structural roof reinforcement fees.

