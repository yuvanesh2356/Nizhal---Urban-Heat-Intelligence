import React, { useState } from 'react';
import { 
  Database, 
  Upload, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  Layers, 
  ExternalLink,
  ShieldCheck,
  Info,
  Calendar,
  Sparkles,
  Satellite,
  Thermometer,
  Leaf,
  Building2
} from 'lucide-react';
import type { Dataset, Tab } from '../types';
import { API_BASE } from '../api';

interface DataMethodologyProps {
  data: Dataset;
  mode: 'demo' | 'observed';
  onSetMode: (mode: 'demo' | 'observed') => void;
  observedAvailable: boolean;
  onImportPopulation: (file: File, source: string, adminToken?: string) => Promise<void>;
  onImportLandsat: (file: File, adminToken?: string) => Promise<void>;
  onExportPdf: () => void;
  isBusy: boolean;
}

export function DataMethodology({
  data,
  mode,
  onSetMode,
  observedAvailable,
  onImportPopulation,
  onImportLandsat,
  onExportPdf,
  isBusy
}: DataMethodologyProps) {
  const [popFile, setPopFile] = useState<File | null>(null);
  const [popSource, setPopSource] = useState('');
  const [landsatFile, setLandsatFile] = useState<File | null>(null);
  const [adminToken, setAdminToken] = useState('');

  const handleUploadPopulation = async () => {
    if (!popFile || !popSource.trim()) return;
    await onImportPopulation(popFile, popSource, adminToken.trim() || undefined);
    setPopFile(null);
    setPopSource('');
  };

  const handleUploadLandsat = async () => {
    if (!landsatFile) return;
    await onImportLandsat(landsatFile, adminToken.trim() || undefined);
    setLandsatFile(null);
  };

  return (
    <div className="space-y-8">

      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-800 font-semibold text-xs uppercase tracking-wider mb-1">
              <ShieldCheck size={16} />
              <span>Transparent & Provenance-Backed</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Data Pipeline, Scientific Formulas & Limitations
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every data source, derivation formula, and mathematical assumption is disclosed honestly.
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-1">
            <span className="text-[11px] text-slate-500 font-medium">
              Active Mode (switch in top bar):{' '}
              <strong className="text-emerald-900">
                {mode === 'observed' ? 'Landsat 8 Observed' : 'Demo Scenario'}
              </strong>
            </span>
            <span className="text-[10px] text-purple-800">
              {data.metadata.population_status !== 'User-imported ward totals'
                ? 'Population values are modeled/synthetic estimates, not verified Census population counts.'
                : `Population source: ${data.metadata.population_source}`}
            </span>
          </div>
        </div>
      </div>

      {/* Section 1: Provenance & Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          1. Data Inventory & Provenance Classification
        </h3>
        <p className="text-xs text-slate-500">
          NIZHAL strictly distinguishes between real-world physical observations, derived spatial indices, and simulated planning assumptions.
        </p>

        <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
              <tr>
                <th className="py-2.5 px-4">Dataset</th>
                <th className="py-2.5 px-4">Classification</th>
                <th className="py-2.5 px-4">Primary Source</th>
                <th className="py-2.5 px-4">Spatial Resolution</th>
                <th className="py-2.5 px-4">Date / Coverage</th>
                <th className="py-2.5 px-4">Attribution / License</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 px-4 font-bold text-slate-900">
                  Chennai Ward Boundaries
                </td>
                <td className="py-2.5 px-4">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    REAL VECTOR GIS
                  </span>
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  DataMeet Municipal Spatial Data
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  200 Administrative Wards
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  Historical Corporation delineation
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  <a href="https://github.com/datameet/Municipal_Spatial_Data" target="_blank" rel="noreferrer" className="text-emerald-800 hover:underline flex items-center gap-1">
                    CC BY 4.0 DataMeet <ExternalLink size={11} />
                  </a>
                </td>
              </tr>

              <tr>
                <td className="py-2.5 px-4 font-bold text-slate-900">
                  Surface Temperature (ST_B10)
                </td>
                <td className="py-2.5 px-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    mode === 'observed'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}>
                    {mode === 'observed' ? 'REAL OBSERVATION' : 'SEEDED SYNTHETIC'}
                  </span>
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  USGS Landsat 8/9 C2 L2 via Planetary Computer
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  30 m grid (100 m native TIR)
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  2025-03-15 (0.55% scene cloud)
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  <a href="https://www.usgs.gov/landsat-missions" target="_blank" rel="noreferrer" className="text-emerald-800 hover:underline flex items-center gap-1">
                    USGS Public Domain <ExternalLink size={11} />
                  </a>
                </td>
              </tr>

              <tr>
                <td className="py-2.5 px-4 font-bold text-slate-900">
                  Vegetation (NDVI) & Built (NDBI)
                </td>
                <td className="py-2.5 px-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    mode === 'observed'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}>
                    {mode === 'observed' ? 'DERIVED FROM BANDS' : 'SEEDED SYNTHETIC'}
                  </span>
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  Landsat Surface Reflectance (B4, B5, B6)
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  30 m spatial resolution
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  Same scene overpass
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  Standard USGS scale factors
                </td>
              </tr>

              <tr>
                <td className="py-2.5 px-4 font-bold text-slate-900">
                  Ward Population
                </td>
                <td className="py-2.5 px-4">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                    EXPOSURE PROXY
                  </span>
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  {data.metadata.population_status || 'Synthetic density × real area'}
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  Ward-level aggregate
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  Custom import supported
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  User-supplied or benchmark
                </td>
              </tr>

              <tr>
                <td className="py-2.5 px-4 font-bold text-slate-900">
                  Intervention Effects & Costs
                </td>
                <td className="py-2.5 px-4">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                    PLANNING BENCHMARKS
                  </span>
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  Literature-guided municipal assumptions
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  Ward-average mature effects
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  1 to 5 years maturity
                </td>
                <td className="py-2.5 px-4 text-slate-600">
                  Explicitly non-causal models
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 2: Scientific Explanations */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          2. Core Scientific Concepts & Formulas
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* LST vs Air Temp */}
          <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1.5">
            <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5 text-amber-800">
              <Thermometer size={15} />
              <span>Land Surface Temperature (LST) vs Air Temperature</span>
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              LST measures the radiative skin temperature of roofs, roads, and foliage viewed by the satellite sensor. On sunny afternoons in Chennai, asphalt and concrete roofs can reach 45–55°C, while ambient air temperature (measured 2 meters above ground by weather stations) is typically 34–38°C. LST pinpoints where radiant heat traps form.
            </p>
            <div className="p-2 bg-white rounded border border-slate-200 text-[11px] font-mono text-slate-800">
              LST (°C) = ST_B10_DN × 0.00341802 + 149 − 273.15
            </div>
          </div>

          {/* Vegetation (NDVI) */}
          <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1.5">
            <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5 text-emerald-800">
              <Leaf size={15} />
              <span>Normalized Difference Vegetation Index (NDVI)</span>
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Green chlorophyll absorbs visible red light and strongly reflects near-infrared (NIR). NDVI ranges from −1 to +1. In urban Chennai, values below 0.1 indicate asphalt, bare soil, or water; 0.15–0.35 represents sparse street vegetation; and &gt;0.4 indicates dense canopies (e.g. Guindy National Park, Theosophical Society).
            </p>
            <div className="p-2 bg-white rounded border border-slate-200 text-[11px] font-mono text-slate-800">
              NDVI = (SR_B5 − SR_B4) / (SR_B5 + SR_B4)
            </div>
          </div>

          {/* Built-Up (NDBI) */}
          <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1.5">
            <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5 text-slate-800">
              <Building2 size={15} />
              <span>Normalized Difference Built-Up Index (NDBI)</span>
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Impervious surfaces like concrete and tin roofs exhibit higher reflectance in shortwave-infrared (SWIR) than in near-infrared (NIR). Positive NDBI values flag dense built fabric with high thermal inertia that stores solar radiation during daytime and radiates it well into the humid night.
            </p>
            <div className="p-2 bg-white rounded border border-slate-200 text-[11px] font-mono text-slate-800">
              NDBI = (SR_B6 − SR_B5) / (SR_B6 + SR_B5)
            </div>
          </div>

          {/* Heat Risk Index */}
          <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1.5">
            <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5 text-rose-800">
              <ShieldCheck size={15} />
              <span>Transparent Heat-Risk Composite Index (0–100)</span>
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Rather than an opaque black-box ML model, NIZHAL uses an explainable multi-criteria index anchored against physical ranges:
            </p>
            <div className="p-2 bg-white rounded border border-slate-200 text-[11px] font-mono text-slate-800 leading-relaxed">
              Risk = 100 × [0.65 × LST_norm + 0.20 × (1 − NDVI_norm) + 0.15 × NDBI_norm]<br />
              <span className="text-[10px] text-slate-500">Anchors: LST 28–46°C, NDVI −0.1–0.7, NDBI −0.3–0.5</span>
            </div>
          </div>

        </div>
      </div>

      {/* Section 3: Data Ingestion & Custom Datasets */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-amber-950 space-y-0.5">
          <div className="font-bold">Protected Shared Dataset Imports</div>
          <p className="text-[11px] text-amber-900">
            Modifying shared Landsat or population datasets requires the server-side <code className="font-mono bg-amber-100 px-1 rounded">ADMIN_TOKEN</code>. Public demo visitors can leave this blank and use all read/compute features.
          </p>
        </div>
        <input
          type="password"
          value={adminToken}
          onChange={(e) => setAdminToken(e.target.value)}
          placeholder="Optional Admin Token (memory only)"
          autoComplete="off"
          className="sm:w-64 text-xs px-3 py-2 rounded-xl border border-amber-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Upload Custom Landsat ZIP */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-1">
              <Upload size={15} className="text-emerald-700" />
              <span>Ingest Custom Landsat 8/9 Bundle (ZIP)</span>
            </div>
            <p className="text-xs text-slate-500">
              Upload aligned, unscaled Collection 2 Level-2 GeoTIFFs clipped to Chennai bounds:
            </p>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 font-mono text-[10px] text-slate-700 my-2 leading-relaxed">
              ST_B10.tif · SR_B4.tif · SR_B5.tif<br />
              SR_B6.tif · QA_PIXEL.tif · QA_RADSAT.tif<br />
              metadata.json (source, scene_id, date)
            </div>
            <p className="text-[10px] text-slate-400">
              Max ZIP size: 100 MB. The backend performs QA masking, cloud clearing, and recomputes zonal statistics for all 200 wards atomically.
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <input
              type="file"
              accept=".zip"
              onChange={(e) => setLandsatFile(e.target.files?.[0] || null)}
              className="text-xs file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
            />
            <button
              type="button"
              onClick={handleUploadLandsat}
              disabled={isBusy || !landsatFile}
              className="w-full py-2 px-3 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-xs transition-colors disabled:opacity-50"
            >
              Process & Ingest Landsat Scene
            </button>
          </div>
        </div>

        {/* Upload Custom Population CSV */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-1">
              <Upload size={15} className="text-purple-700" />
              <span>Ingest Verified Ward Population (CSV)</span>
            </div>
            <p className="text-xs text-slate-500">
              Replace synthetic densities with official Census or municipal ward totals:
            </p>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 font-mono text-[10px] text-slate-700 my-2">
              ward_id,population<br />
              1,34500<br />
              2,41200 ... 200,38900
            </div>
            <input
              type="text"
              placeholder="e.g. GCC 2024 Household Survey, Urban Planning Dept"
              value={popSource}
              onChange={(e) => setPopSource(e.target.value)}
              className="w-full text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none mb-2"
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <input
              type="file"
              accept=".csv"
              onChange={(e) => setPopFile(e.target.files?.[0] || null)}
              className="text-xs file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
            />
            <button
              type="button"
              onClick={handleUploadPopulation}
              disabled={isBusy || !popFile || !popSource.trim()}
              className="w-full py-2 px-3 rounded-lg bg-purple-800 hover:bg-purple-900 text-white font-semibold text-xs transition-colors disabled:opacity-50"
            >
              Import & Refresh Population Exposures
            </button>
          </div>
        </div>

      </div>

      {/* Section 4: Exports & Limitations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Data Downloads */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <Download size={15} className="text-emerald-700" />
            <span>Export & Interoperability</span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Download raw analytical data for GIS workflows in QGIS/ArcGIS, or export high-resolution PDF briefings for municipal committee meetings:
          </p>
          <div className="space-y-2 pt-1">
            <a
              href={`${API_BASE}/api/report.csv?mode=${mode}`}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
            >
              <span>Download 200-Ward Dataset (CSV)</span>
              <Download size={14} />
            </a>
            <button
              type="button"
              onClick={onExportPdf}
              disabled={isBusy}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors disabled:opacity-50"
            >
              <span>Download Scenario Executive Briefing (PDF)</span>
              <FileText size={14} />
            </button>
          </div>
        </div>

        {/* Known Limitations & Ethical Guardrails */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <AlertCircle size={15} className="text-amber-600" />
            <span>Scientific Limitations & Ethical Disclosures</span>
          </div>
          <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside leading-relaxed">
            <li><strong>Single Observation Date:</strong> The included observed scene was captured on 2025-03-15 at ~10:30 AM IST. It is a historical snapshot, not a continuous live air-temperature weather feed.</li>
            <li><strong>Thermal Grid Resolution:</strong> Native Landsat 8 thermal band resolution is ~100 m resampled to 30 m; it reflects ward-scale thermal patterns rather than individual roof-level detail.</li>
            <li><strong>Non-Guaranteed Cooling:</strong> Modeled intervention cooling reflects potential mature canopy/albedo reductions; real-world microclimate depends on sea breezes, wind tunnels, and building geometry.</li>
          </ul>
        </div>

      </div>

    </div>
  );
}
