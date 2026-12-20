# NIZHAL (நிழல்) – Urban Heat Intelligence & Cooling Optimization Platform
# Executive Demonstration Script & Presentation Guide

**Platform Name:** NIZHAL (நிழல் — Tamil for *Shadow*)  
**Tagline:** Intelligent Urban Heat Monitoring & Cooling Solutions  
**Target Presentation Duration:** 8 to 12 Minutes  
**Audience:** Municipal Commissioners, Urban Resilience Engineers, City Planners, Technical Evaluators  
**Application URL:** `http://localhost:8000`  

---

## Demonstration Checklist & Setup

Before starting the presentation:
1. Ensure the backend server is running:
   ```powershell
   .venv\Scripts\python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
   ```
2. Open Chrome or Edge and navigate to `http://localhost:8000`.
3. Press `F11` (or browser fullscreen mode) for a clean, distraction-free display.
4. Verify that the mode indicator in the top header is set to **`Landsat 8 Observed`**.

---

## 12-Step Demonstration Flow

```
[ Step 1: Hook & Introduction ] ─────────► [ Step 2: 200 Wards GIS Exploration ]
                                                         │
                                                         ▼
[ Step 4: Ward 119 Deep-Dive ] ◄───────── [ Step 3: Heat-Risk Layer Switching ]
         │
         ▼
[ Step 5: City Analytics Histogram ] ────► [ Step 6: NDVI vs LST Empirical Proof ]
                                                         │
                                                         ▼
[ Step 8: What-If Simulation Run ] ◄───── [ Step 7: 4-Question Analytical Card ]
         │
         ▼
[ Step 9: Save Scenario to DB ] ────────► [ Step 10: OR-Tools Optimization ]
                                                         │
                                                         ▼
[ Step 12: Executive PDF Export ] ◄────── [ Step 11: Data Provenance & Science ]
```

---

### Step 1: Introduction & The Chennai Heat Crisis (0:00 – 1:00)

- **What to Click:** Keep the home screen visible on the **Heat Explorer** tab.
- **What to Show:** The 4 top KPI cards (Mean LST, High-Risk Wards, Exposed Population, Mean NDVI) and the data lineage strip showing *USGS Landsat 8 Observation (2025-03-15)*.
- **Speaker Narration:**
  > *"Good morning. Chennai is facing a critical urban climate crisis. Every summer, temperatures breach 42°C with 80% humidity, pushing the heat index past 50°C. In dense working-class neighborhoods, concrete and asphalt trap sensible heat, creating lethal microclimate heat traps.*
  >
  > *Municipal commissioners and urban planners face a fundamental dilemma: cooling budgets are strictly finite. How does a city decide where to plant the next 10,000 trees or paint 50,000 square meters of cool roofs to save the most lives per rupee spent?*
  >
  > *This is NIZHAL (நிழல்) — an open, mathematically rigorous urban heat intelligence and cooling optimization platform built specifically for the Greater Chennai Corporation. The name Nizhal means 'Shadow' in Tamil, reflecting our mission to create cooler, greener, and shaded urban habitats."*

---

### Step 2: Exploring Chennai's 200 Administrative Wards (1:00 – 2:00)

- **What to Click:** 
  1. Click the map zoom out button (`−`) and zoom in button (`+`).
  2. Click the crosshair icon (`LocateFixed`) in the top-right of the map to fit bounds.
  3. Click the basemap dropdown and switch from `Carto Positron` to `Esri Satellite`.
- **What to Show:** Smooth Leaflet map navigation rendering all 200 real DataMeet Chennai administrative ward polygons over high-resolution satellite imagery.
- **What to Explain:**
  > *"NIZHAL does not use synthetic shapes or random bounding boxes. Every polygon you see represents one of Chennai's 200 official administrative wards from DataMeet, projected in UTM Zone 44N.*
  >
  > *Notice that NIZHAL works completely out-of-the-box without requiring paid API keys. We seamlessly integrate OpenStreetMap, Carto, and high-resolution Esri satellite imagery so planners can verify real rooftops and road corridors directly within the tool."*

---

### Step 3: Layer Switching – From Heat Traps to Canopy Deficits (2:00 – 3:00)

- **What to Click:** 
  1. Switch basemap back to `Carto Positron`.
  2. Click **`Surface Heat (LST)`** on the toolbar.
  3. Click **`Vegetation (NDVI)`**.
  4. Click **`Heat-Risk Score`**.
- **What to Show:** Dynamic choropleth color transitions from amber/crimson (temperature) to forest green (vegetation) to multi-colored vulnerability tiers (Heat-Risk).
- **What to Explain:**
  > *"Using the segmented toolbar above the map, we switch between physical layers. This is Land Surface Temperature derived from USGS Landsat 8 Band 10.*
  >
  > *When we toggle to Vegetation Index (NDVI), the story becomes immediate: Central and North Chennai have virtually zero green canopy. When we switch to our composite Heat-Risk Score, NIZHAL synthesizes thermal intensity (65%), canopy deficit (20%), and built-up concrete concentration (15%) into a 0 to 100 vulnerability index."*

---

### Step 4: Ward Deep-Dive & Explainable Recommendations (3:00 – 4:15)

- **What to Click:** 
  1. In the search box below the map, type `119`.
  2. Click on **Ward 119** in the table or directly on the map.
- **What to Show:** The **Ward Inspector Scorecard** updates on the right. Highlights LST of 41.09°C, NDVI of 0.323, Elevated badge (61.7/100), and priority rank #1 recommendation.
- **What to Explain:**
  > *"Let's inspect Ward 119 in Teynampet Zone. Notice the immediate diagnostic breakdown: baseline radiometric surface temperature is 41.09°C. NDVI is 0.323, and the ward is categorized as Elevated.*
  >
  > *Crucially, NIZHAL doesn't just show problems; it provides explainable decision support. The engine evaluates suitability and recommends Cool Roof Coatings as Priority Rank #1. Because Ward 119 is densely packed with residential roofs and tin sheds, reflective coatings yield the fastest, single-season thermal reduction."*
- **Transition Action:** Click the button **"Simulate Interventions in Ward 119"**.

---

### Step 5: City Analytics – Temperature Distribution (4:15 – 5:30)

- **What to Click:** Click **City Analytics** in the sidebar navigation.
- **What to Show:** The Surface Temperature Distribution Histogram with color-coded buckets and the prominent 38°C danger threshold.
- **What to Explain:**
  > *"Moving to City Analytics, we step back from individual wards to examine the macro-level urban picture. Look at this histogram:*
  >
  > *Across Chennai's 200 wards, 61 wards cross the critical 38°C threshold. In human physiology and urban epidemiology, 38°C surface heat marks the inflection point where heat-related morbidity, cardiovascular distress, and domestic cooling demands spike exponentially. This gives city leadership the exact operational scale of the challenge."*

---

### Step 6: Empirical Proof – Vegetation vs. Heat Scatter Plot (5:30 – 6:45)

- **What to Click:** Scroll down to the **Vegetation (NDVI) vs Surface Heat** scatter plot. Hover over individual points in the upper-left quadrant.
- **What to Show:** Interactive tooltip showing ward name, zone, LST, and NDVI. Points in the upper-left appear in crimson.
- **What to Explain:**
  > *"This scatter plot provides empirical remote sensing proof: each dot represents one Chennai ward. Notice the clear negative slope.*
  >
  > *Wards in the upper-left quadrant—with canopy indices below 0.20—consistently suffer surface temperatures above 40°C. Conversely, wards near Guindy National Park or the Theosophical Society with NDVI above 0.40 are buffered by up to 5°C. This proves that urban greening in Chennai is not an aesthetic luxury; it is critical public health infrastructure."*

---

### Step 7: Explainable Policy Breakdown (6:45 – 7:30)

- **What to Click:** Point out the **Analytical Breakdown Card** beneath the scatter plot and histogram.
- **What to Show:** The 4 numbered items: *1. What is measured? 2. Why is it important? 3. What does it indicate? 4. What decision can be made?*
- **What to Explain:**
  > *"Every single chart in NIZHAL incorporates a four-part analytical card. We explicitly answer: What is measured? Why is it important? What does it indicate? And most importantly: What decision should the Municipal Corporation make? This ensures that junior engineers and senior administrators alike draw actionable conclusions from spatial data."*

---

### Step 8: What-If Intervention Simulator (7:30 – 8:45)

- **What to Click:** 
  1. Click **What-If Simulator** in the sidebar.
  2. Confirm Ward 119 is selected.
  3. Move the **Cool Roofs** slider to `4` (4,000 m²).
  4. Move the **Tree Plantation** slider to `3` (300 native saplings).
  5. Click **"Simulate & Add to Scenario"**.
- **What to Show:** Live calculation: Ward investment ₹50 Lakh. The Scenario Impact card updates to show modeled cooling of **−0.68°C**, and risk reduction from 74 to 67.
- **What to Explain:**
  > *"Now we enter the What-If Simulator. Here, municipal engineers design localized cooling packages across four field-tested interventions: Native Trees, Cool Roof Coatings, Pocket Parks, and Green Corridors.*
  >
  > *We assign 4 units of cool roofs and 3 units of shade trees to Ward 119. NIZHAL enforces physical capacity limits based on ward area and built density. When we simulate, NIZHAL calculates the area-normalized cooling effect: a 0.68°C drop in ward-average temperature for an investment of ₹50 Lakh.*
  >
  > *Notice our scientific disclaimer: NIZHAL models mature surface-temperature effects with a realistic 2°C diminishing returns ceiling. We never make uncalibrated or exaggerated claims."*

---

### Step 9: Multi-Ward Planning & Database Persistence (8:45 – 9:30)

- **What to Click:** 
  1. Type `"Central Chennai Resilience Pilot"` in the Scenario Name box.
  2. Click **"Save"**.
  3. Point to the **Saved Database Scenarios** list below.
- **What to Show:** Green toast confirmation: *"Scenario saved to database"*. The scenario appears in the saved list with ward count and total cost.
- **What to Explain:**
  > *"City planning is collaborative and iterative. NIZHAL allows administrators to add multiple wards into a unified municipal scenario, review the cumulative citywide population-weighted cooling, and save plans directly into our persistent database. Planners can retrieve, modify, or delete scenarios at any time."*

---

### Step 10: Google OR-Tools Budget Optimizer (9:30 – 10:45)

- **What to Click:** 
  1. Click **Cooling Optimizer** in the sidebar.
  2. Click the preset pill **`₹100L`** (₹100 Lakh / ₹1 Crore budget).
  3. Ensure **"Prioritize Higher-Risk Wards (Equity Weight)"** is checked.
  4. Click **"Solve Optimal Cooling Allocation"**.
- **What to Show:** 
  - Status badge: `OPTIMAL`.
  - Total Allocated: `₹100.00 Lakh` (100% utilized).
  - Allocation Table populates with recommended units across 4 priority wards.
  - "Why was this allocation selected?" reasoning card.
- **What to Explain:**
  > *"Now, the core decision-support innovation of NIZHAL: Suppose the Municipal Commissioner allocates an annual cooling budget of ₹1 Crore. With 200 wards and 4 intervention types, there are millions of possible combinations. How do we find the mathematical optimum?*
  >
  > *We formulated this as an Integer Linear Program solved by Google OR-Tools CP-SAT. Within one second, the solver achieves proven mathematical optimality. It assigns 14 discrete intervention packages across 4 priority wards, maximizing population-weighted cooling while honoring physical capacity caps.*
  >
  > *Because we enabled Equity Prioritization, the solver prioritized vulnerable wards with higher baseline risk scores. Every single rupee is mathematically accounted for."*
- **Action:** Click **"Open in What-If Simulator"** to demonstrate one-click transfer into the manual simulation studio.

---

### Step 11: Data Provenance, Science & Custom Ingestion (10:45 – 11:30)

- **What to Click:** Click **Data & Methodology** in the sidebar.
- **What to Show:** 
  - Data Inventory Table showing *Real Observation*, *Real Vector GIS*, and *Planning Benchmarks*.
  - Mathematical formulas for LST, NDVI, NDBI, and Risk Index.
  - The custom **Landsat ZIP Ingestion** and **Population CSV Ingestion** drop zones.
- **What to Explain:**
  > *"NIZHAL is built on a foundation of complete scientific auditability. In Data & Methodology, we document every formula: USGS digital number scaling, vegetation ratios, and QA bitmask filtering.*
  >
  > *Furthermore, NIZHAL is not locked to one historical scene. The ingestion pipelines allow GCC to upload newly acquired Landsat 8 or 9 satellite bundles or import updated municipal census ward counts, automatically recomputing zonal statistics across all 200 wards atomically."*

---

### Step 12: Executive Report Export & Conclusion (11:30 – 12:00)

- **What to Click:** Click the **"Export Plan PDF"** button in the top header. Open the downloaded PDF in the browser viewer.
- **What to Show:** Publication-quality executive PDF briefing displaying scenario costs, city population-weighted cooling, detailed ward-by-ward allocation tables, and USGS data provenance.
- **Speaker Narration (Closing):**
  > *"Finally, with a single click, administrators can export an executive PDF briefing containing the complete optimized cooling blueprint, ready for municipal committee approval and field deployment.*
  >
  > *NIZHAL takes raw Earth observation data from 700 kilometers in orbit and transforms it into actionable, equitable, and cost-effective cooling on Chennai's streets. Thank you."*

---

## Presentation Q&A Defense Sheet

| Potential Evaluator Question | Recommended Direct Answer |
|---|---|
| **"Why Land Surface Temperature instead of air temperature?"** | *"Satellites measure radiant skin temperature. On sunny Chennai afternoons, asphalt and concrete reach 45°C–55°C, heating the ambient air. LST is crucial because it pinpoints the physical radiative surfaces causing microclimate heat traps that weather stations cannot locate."* |
| **"Is this optimization realistic for municipal procurement?"** | *"Yes. We formulated discrete integer packages (e.g. 1,000 m² cool roofs, 100 trees) rather than continuous fractions, bound each ward by area-based capacity constraints, and enforced a 2.0°C diminishing returns ceiling to ensure practical feasibility."* |
| **"Can this be deployed in other cities?"** | *"Absolutely. The architecture is fully modular. Ingesting any Indian municipality's ward GeoJSON and USGS Landsat bands requires zero code modifications."* |

