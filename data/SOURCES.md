# Data sources and provenance

Retrieved and processed on 2026-11-05.

1. **Ward geometry:** DataMeet Municipal Spatial Data, Chennai Wards.geojson.
   - Repository: https://github.com/datameet/Municipal_Spatial_Data
   - Bytes: https://raw.githubusercontent.com/datameet/Municipal_Spatial_Data/master/Chennai/Wards.geojson
   - License: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/; attribution: DataMeet India community, Chennai Municipal Spatial Data. Source README retained as `BOUNDARY_SOURCE_README.md`. Original retained as `wards-source.geojson`. Source Ward 0 (St. Thomas Mount) is excluded from analytics. Validity repair and light topology-preserving simplification are applied in code; UTM44N area is calculated before simplification. Current ward delineation is unverified.
2. **Landsat:** USGS Landsat Collection 2 Level-2, via Microsoft Planetary Computer.
   - Dataset: https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2
   - STAC: https://planetarycomputer.microsoft.com/api/stac/v1
   - Actual item: LC08_L2SP_142051_20250315_02_T1
   - Acquisition: 2025-03-15; scene cloud cover 0.55%.
   - `landsat-item.json` preserves full catalog metadata and original unsigned source asset URLs.
   - `satellite/` contains six spatially clipped GeoTIFFs, retaining the original grid and digital-number scaling.
   - Clip: longitude 80.08–80.34, latitude 12.82–13.28; includes all source ward extents.
   - USGS methodology: https://www.usgs.gov/landsat-missions/landsat-collection-2-surface-temperature
   - Scale factors: https://www.usgs.gov/faqs/how-do-i-use-a-scale-factor-landsat-level-2-science-products
   - Landsat data are openly available USGS data; no fabricated satellite values are included.
3. **Population:** deterministic synthetic population from a seeded density distribution and real ward area. Explicitly not authoritative demographic data. Replace with correctly aligned sourced ward totals for decision use.
4. **Intervention assumptions:** developer-defined costs, effects and capacities for a hackathon simulation. Not measured or externally validated. See README formulas and `backend/app/engine.py`.
5. **Map tiles:** CARTO light basemap; attribution to OpenStreetMap contributors and CARTO is displayed in the map. Remote tiles are optional context; core ward layers are bundled locally.

`manifest-sha256.json` records checksums of the source geometry, STAC item, raster bands and processed statistics. Never interpret the demo dataset or the synthetic population as observed data.
