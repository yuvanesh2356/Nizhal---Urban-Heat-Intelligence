import React, { useState } from 'react';
import { X, BookOpen, Layers, SlidersHorizontal, ScanLine, Database, ShieldCheck, ArrowRight, HelpCircle } from 'lucide-react';

export function HowItWorksModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'overview' | 'explorer' | 'analytics' | 'simulator' | 'optimizer' | 'science'>('overview');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-100 text-emerald-800">
              <BookOpen size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">How NIZHAL (நிழல்) Works</h2>
              <p className="text-xs text-slate-500">Platform guide, scientific methodology & decision workflows</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Close platform guide"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 px-6 bg-white overflow-x-auto gap-2">
          {[
            { id: 'overview', label: 'Overview & Mission' },
            { id: 'explorer', label: 'Heat Explorer' },
            { id: 'analytics', label: 'City Analytics' },
            { id: 'simulator', label: 'What-If Simulator' },
            { id: 'optimizer', label: 'Cooling Optimizer' },
            { id: 'science', label: 'Physics & Formulas' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`py-3 px-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-emerald-600 text-emerald-800'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4 text-slate-700 text-sm leading-relaxed">
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-4 text-emerald-900">
                <h3 className="font-semibold text-emerald-950 flex items-center gap-2">
                  <ShieldCheck size={18} />
                  Chennai Urban Heat Challenge
                </h3>
                <p className="text-xs mt-1 text-emerald-800">
                  Chennai experiences severe Urban Heat Island (UHI) effects where dense concrete buildings, dark asphalt roads, and dwindling canopy cover elevate surface temperatures up to 8–12°C higher than surrounding vegetated areas.
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-900 mb-1">What is NIZHAL (நிழல்)?</h4>
                <p className="text-xs text-slate-600">
                  NIZHAL (நிழல் — meaning "Shadow" in Tamil) is an end-to-end urban heat intelligence and cooling investment optimizer designed for municipal planners, civic administrators, and resilience engineers in Greater Chennai Corporation (GCC).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="font-semibold text-xs text-slate-800 mb-1">1. Identify Vulnerability</div>
                  <p className="text-[11px] text-slate-500">
                    Pinpoint the hottest, least vegetated, and most densely populated wards using USGS Landsat thermal observations.
                  </p>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="font-semibold text-xs text-slate-800 mb-1">2. Simulate Interventions</div>
                  <p className="text-[11px] text-slate-500">
                    Model before-and-after cooling impacts of tree planting, reflective cool roofs, pocket parks, and green corridors.
                  </p>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="font-semibold text-xs text-slate-800 mb-1">3. Optimize Budgets</div>
                  <p className="text-[11px] text-slate-500">
                    Use Google OR-Tools integer programming to maximize citywide cooling return within strict budget constraints.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'explorer' && (
            <div className="space-y-3">
              <h3 className="font-semibold text-slate-900">Exploring Chennai Wards</h3>
              <p className="text-xs text-slate-600">
                The Heat Explorer renders all 200 Chennai administrative wards with real vector geometries from DataMeet.
              </p>
              <ul className="text-xs space-y-2 list-disc list-inside text-slate-600">
                <li><strong className="text-slate-800">Choropleth Layers:</strong> Switch between Land Surface Temperature (LST), Normalized Difference Vegetation Index (NDVI), Built-Up Index (NDBI), Heat-Risk Score, and Population exposure proxy.</li>
                <li><strong className="text-slate-800">Basemap Switcher:</strong> Switch between OpenStreetMap (default) and high-resolution Esri satellite imagery without requiring paid API keys.</li>
                <li><strong className="text-slate-800">Ward Inspector:</strong> Click any ward to view its thermal profile, canopy deficit, built-up intensity, and explainable rule-based intervention opportunities.</li>
              </ul>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-3">
              <h3 className="font-semibold text-slate-900">City-Level Analytics & Decision Metrics</h3>
              <p className="text-xs text-slate-600">
                Every chart answers four essential urban intelligence questions:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <span className="font-bold text-emerald-800">1. What is measured?</span>
                  <p className="text-slate-600 mt-0.5">Precise radiometric temperatures and spatial indices across all 200 wards.</p>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <span className="font-bold text-emerald-800">2. Why is it important?</span>
                  <p className="text-slate-600 mt-0.5">Identifies urban heat traps where heat-related morbidity and energy consumption spike.</p>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <span className="font-bold text-emerald-800">3. What does it indicate?</span>
                  <p className="text-slate-600 mt-0.5">Reveals the inverse relationship between canopy cover and surface temperature.</p>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <span className="font-bold text-emerald-800">4. What decision to make?</span>
                  <p className="text-slate-600 mt-0.5">Enables GCC to allocate urban greening grants to the top priority zones.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'simulator' && (
            <div className="space-y-3">
              <h3 className="font-semibold text-slate-900">What-If Intervention Simulator</h3>
              <p className="text-xs text-slate-600">
                Test custom intervention packages for any Chennai ward:
              </p>
              <div className="text-xs space-y-2 text-slate-600">
                <p><strong>1. Select a ward:</strong> Pick any of the 200 wards. NIZHAL loads its baseline LST, vegetation index, and land area.</p>
                <p><strong>2. Configure interventions:</strong> Adjust units of Trees (100 trees), Cool Roofs (1,000 m²), Pocket Parks (1,000 m²), and Green Corridors (500 m).</p>
                <p><strong>3. View before vs after:</strong> Compare baseline LST with modeled post-intervention surface temperatures, investment cost in ₹ Lakh, and population benefited.</p>
                <p><strong>4. Physical constraints:</strong> NIZHAL enforces physical capacity limits based on ward area and built density, with a conservative 2°C maximum cooling cap per ward to avoid unrealistically inflated claims.</p>
              </div>
            </div>
          )}

          {activeTab === 'optimizer' && (
            <div className="space-y-3">
              <h3 className="font-semibold text-slate-900">Budget-Constrained OR-Tools Optimizer</h3>
              <p className="text-xs text-slate-600">
                City budgets are finite. NIZHAL formulates cooling allocation as an Integer Linear Program (ILP) solved using <strong>Google OR-Tools CP-SAT</strong>:
              </p>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs font-mono text-slate-800">
                Maximize: Σ (Population_w × ModeledCooling_w × EquityWeight_w)<br />
                Subject to:<br />
                &nbsp;&nbsp;• Σ (Units_w,i × Cost_i) ≤ AvailableBudget_Lakh<br />
                &nbsp;&nbsp;• Units_w,i ≤ Capacity_w,i (for each ward & intervention)<br />
                &nbsp;&nbsp;• Total Cooling_w ≤ 2.0°C (diminishing return ceiling)
              </div>
              <p className="text-xs text-slate-600">
                The solver proves mathematical optimality (or returns a proven feasible solution within the 10-second search window). You can then send the optimized allocation to the What-If Simulator with one click!
              </p>
            </div>
          )}

          {activeTab === 'science' && (
            <div className="space-y-3">
              <h3 className="font-semibold text-slate-900">Scientific Pipeline & Formulas</h3>
              <div className="text-xs space-y-2.5 text-slate-600">
                <div>
                  <strong className="text-slate-800">1. Landsat 8/9 C2 L2 Surface Temperature:</strong>
                  <div className="font-mono bg-slate-50 p-2 rounded border border-slate-200 mt-1">
                    LST (°C) = DN × 0.00341802 + 149 − 273.15
                  </div>
                </div>
                <div>
                  <strong className="text-slate-800">2. Spectral Vegetation & Built-Up Indices:</strong>
                  <div className="font-mono bg-slate-50 p-2 rounded border border-slate-200 mt-1">
                    NDVI = (NIR − Red) / (NIR + Red)<br />
                    NDBI = (SWIR − NIR) / (SWIR + NIR)
                  </div>
                </div>
                <div>
                  <strong className="text-slate-800">3. Transparent Heat-Risk Index (0–100):</strong>
                  <div className="font-mono bg-slate-50 p-2 rounded border border-slate-200 mt-1">
                    Risk = 100 × [0.65 × HeatNormalized + 0.20 × (1 − NDVINormalized) + 0.15 × NDBINormalized]
                  </div>
                </div>
                <div>
                  <strong className="text-slate-800">4. Cloud and Quality Assurance Masking:</strong>
                  <p className="mt-1">
                    Bits 0–5 of USGS QA_PIXEL mask out fill, dilated cloud, cirrus, cloud, cloud shadow, and snow. Any saturated radiometry from QA_RADSAT is rigorously excluded.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            NIZHAL (நிழல்) – Urban Heat Intelligence Platform · Chennai, Tamil Nadu
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-medium text-xs transition-colors shadow-xs"
          >
            Got it, explore platform
          </button>
        </div>

      </div>
    </div>
  );
}

