import React, { useState, useMemo } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Leaf, 
  Building2, 
  Sparkles, 
  Filter, 
  Search, 
  HelpCircle,
  ChevronDown,
  Layers,
  Info
} from 'lucide-react';
import type { Dataset, Ward, Tab } from '../types';
import { fmt, fmtValue, calculateZoneSummaries } from '../utils';
import { RiskBadge } from './RiskBadge';

interface CityAnalyticsProps {
  data: Dataset;
  mode: 'demo' | 'observed';
  selectedWardId: string;
  onSelectWard: (id: string) => void;
  clusters: Record<string, number> | null;
  onCalculateClusters: () => void;
  isClustering: boolean;
  onNavigateTab: (tab: Tab) => void;
}

export function CityAnalytics({
  data,
  mode,
  selectedWardId,
  onSelectWard,
  clusters,
  onCalculateClusters,
  isClustering,
  onNavigateTab
}: CityAnalyticsProps) {
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [scatterHoveredWard, setScatterHoveredWard] = useState<Ward | null>(null);

  // Compute Zone Summaries
  const zoneSummaries = useMemo(() => calculateZoneSummaries(data), [data]);

  // Extract all distinct zones
  const distinctZones = useMemo(() => {
    return Array.from(new Set(data.features.map(f => f.properties.zone))).sort();
  }, [data]);

  // Wards filtered by selectedZone (applies to Histogram, Scatter Plot, and Ward Table)
  const zoneWards = useMemo(() => {
    const all = data.features.map(f => f.properties);
    return selectedZone === 'all' ? all : all.filter(w => w.zone === selectedZone);
  }, [data, selectedZone]);

  // Wards with valid LST within the active zone filter
  const validWards = useMemo(() => {
    return zoneWards.filter(w => w.lst !== null);
  }, [zoneWards]);

  // Area-weighted means for the active zone filter
  const activeMeans = useMemo(() => {
    const area = validWards.reduce((s, w) => s + w.area_km2, 0);
    if (area <= 0) return { lst: null as number | null, ndvi: null as number | null };
    const lst = validWards.reduce((s, w) => s + (w.lst ?? 0) * w.area_km2, 0) / area;
    const ndviValid = validWards.filter(w => w.ndvi !== null);
    const ndviArea = ndviValid.reduce((s, w) => s + w.area_km2, 0);
    const ndvi = ndviArea > 0 ? ndviValid.reduce((s, w) => s + (w.ndvi ?? 0) * w.area_km2, 0) / ndviArea : null;
    return { lst: Number(lst.toFixed(1)), ndvi: ndvi !== null ? Number(ndvi.toFixed(3)) : null };
  }, [validWards]);

  // Pearson's r and OLS regression trendline (NDVI -> LST), safely guarding low count or zero variance
  const regression = useMemo(() => {
    const pts = validWards.filter((w): w is Ward & { lst: number; ndvi: number } => w.lst !== null && w.ndvi !== null);
    if (pts.length < 3) return null;
    const n = pts.length;
    const meanX = pts.reduce((s, w) => s + w.ndvi, 0) / n;
    const meanY = pts.reduce((s, w) => s + w.lst, 0) / n;
    let sxx = 0, syy = 0, sxy = 0;
    for (const w of pts) {
      const dx = w.ndvi - meanX;
      const dy = w.lst - meanY;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
    if (sxx <= 1e-12 || syy <= 1e-12) return null;
    const slope = sxy / sxx;
    const intercept = meanY - slope * meanX;
    const r = sxy / Math.sqrt(sxx * syy);
    const minX = Math.min(...pts.map(w => w.ndvi));
    const maxX = Math.max(...pts.map(w => w.ndvi));
    return { n, slope, intercept, r, minX, maxX };
  }, [validWards]);

  // Temperature histogram buckets (<32, 32-35, 35-38, 38-41, 41+)
  const histogramBuckets = useMemo(() => {
    const buckets = [
      { label: '<32°C', min: 0, max: 32, count: 0, color: '#fde08f', desc: 'Cooler baseline / coastal buffer' },
      { label: '32–35°C', min: 32, max: 35, count: 0, color: '#fca35d', desc: 'Moderate urban warmth' },
      { label: '35–38°C', min: 35, max: 38, count: 0, color: '#ee6d41', desc: 'Elevated thermal load' },
      { label: '38–41°C', min: 38, max: 41, count: 0, color: '#cb3335', desc: 'High thermal distress threshold' },
      { label: '41°C+', min: 41, max: 100, count: 0, color: '#8a1834', desc: 'Extreme urban heat trap' },
    ];

    for (const w of validWards) {
      if (w.lst === null) continue;
      for (const b of buckets) {
        if (w.lst >= b.min && w.lst < b.max) {
          b.count += 1;
          break;
        }
      }
    }
    return buckets;
  }, [validWards]);

  // Filtered wards for table
  const filteredTableWards = useMemo(() => {
    return data.features
      .map(f => f.properties)
      .filter(w => {
        const matchesZone = selectedZone === 'all' || w.zone === selectedZone;
        const matchesQuery = 
          w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          w.zone.toLowerCase().includes(searchQuery.toLowerCase()) ||
          w.id.includes(searchQuery);
        return matchesZone && matchesQuery;
      })
      .sort((a, b) => (b.risk ?? -1) - (a.risk ?? -1));
  }, [data, selectedZone, searchQuery]);

  return (
    <div className="space-y-8">
      {/* City Summary Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Chennai City-Level Thermal Intelligence
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Comprehensive statistical synthesis across all {data.summary.wards} wards and 15 administrative zones
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-slate-500 font-medium">Filter by Zone:</span>
            <select
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              aria-label="Filter analytics by Chennai zone"
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="all">All Zones ({data.summary.wards} wards)</option>
              {distinctZones.map(z => (
                <option key={z} value={z}>{z}</option>
              ))}
            </select>
            {selectedZone !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedZone('all')}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                Reset
              </button>
            )}
            <span className="text-[11px] text-slate-500 font-medium ml-1">
              Showing <strong>{validWards.length}</strong> of {zoneWards.length} wards
            </span>
          </div>
        </div>
      </div>

      {/* Row 1: Temperature Distribution Histogram & Vegetation vs LST Scatter */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chart 1: Surface Temperature Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <BarChart3 size={16} className="text-amber-600" />
                <span>Surface Temperature Distribution</span>
              </h3>
              <span className="text-[11px] font-medium text-slate-500">
                {selectedZone === 'all' ? 'City Mean' : `${selectedZone} Mean`}:{' '}
                <strong className="text-slate-800">{activeMeans.lst !== null ? `${activeMeans.lst}°C` : '—'}</strong>
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              {validWards.length} {selectedZone === 'all' ? 'Chennai' : selectedZone} wards grouped by mean radiometric surface temperature
            </p>

            {/* Custom Bar Visualization */}
            <div className="h-52 flex items-end justify-between gap-3 pt-6 pb-2 px-2 border-b border-slate-100">
              {histogramBuckets.map((bucket, i) => {
                const maxCount = Math.max(...histogramBuckets.map(b => b.count), 1);
                const heightPercent = Math.max(8, (bucket.count / maxCount) * 100);
                return (
                  <div key={bucket.label} className="flex-1 flex flex-col items-center group relative">
                    {/* Tooltip on bar hover */}
                    <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] px-2 py-1 rounded shadow-lg pointer-events-none whitespace-nowrap z-20">
                      {bucket.count} wards ({validWards.length > 0 ? ((bucket.count / validWards.length) * 100).toFixed(1) : '0.0'}%)
                    </div>

                    <span className="text-xs font-bold text-slate-800 mb-1.5">
                      {bucket.count}
                    </span>
                    <div
                      className="w-full rounded-t-md transition-all duration-300 hover:brightness-95"
                      style={{
                        height: `${heightPercent}%`,
                        backgroundColor: bucket.color
                      }}
                    />
                    <span className="text-[11px] font-semibold text-slate-600 mt-2">
                      {bucket.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4-Question Analytical Interpretation Card */}
          <div className="mt-5 p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5 text-xs text-slate-600">
            <div className="font-bold text-slate-900 text-[11px] flex items-center gap-1.5 text-emerald-900">
              <Info size={13} className="text-emerald-700" />
              <span>Analytical Breakdown</span>
            </div>
            <div>
              <strong className="text-slate-800">1. Measured:</strong> Radiometric Land Surface Temperature distribution across all valid Chennai wards.
            </div>
            <div>
              <strong className="text-slate-800">2. Importance:</strong> Highlights wards crossing the critical 38°C extreme heat threshold where health risks accelerate.
            </div>
            <div>
              <strong className="text-slate-800">3. Indication:</strong> A significant cluster of wards lies above 38°C, representing severe urban heat island traps.
            </div>
            <div>
              <strong className="text-slate-800">4. Decision:</strong> Prioritize top tier (&gt;38°C) wards for emergency shading and immediate cool-roof deployment.
            </div>
          </div>
        </div>

        {/* Chart 2: Vegetation (NDVI) vs Surface Heat (LST) Scatter Plot */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Leaf size={16} className="text-emerald-600" />
                <span>Vegetation (NDVI) vs Surface Heat (LST)</span>
              </h3>
              <span className="text-[11px] font-medium text-slate-500">
                {regression ? (
                  <>Pearson r = <strong className="text-slate-800">{regression.r.toFixed(2)}</strong> · </>
                ) : null}
                Mean NDVI: <strong className="text-slate-800">{activeMeans.ndvi !== null ? activeMeans.ndvi : '—'}</strong>
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-2">
              {regression
                ? `Linear association (n = ${regression.n}, correlation only — does not prove causation).`
                : 'Insufficient data or variance in current filter to compute correlation.'}
            </p>

            {/* Scatter SVG */}
            <div className="relative h-56 w-full">
              <svg viewBox="0 0 500 220" className="w-full h-full" role="img" aria-label="Scatter plot of NDVI vs LST">
                {/* Axes */}
                <line x1="45" x2="480" y1="185" y2="185" stroke="#cbd5e1" strokeWidth="1" />
                <line x1="45" x2="45" y1="15" y2="185" stroke="#cbd5e1" strokeWidth="1" />

                {/* Y-axis gridlines and labels (LST 25°C to 50°C) */}
                {[28, 34, 40, 46].map((temp) => {
                  const y = 185 - ((temp - 25) / 25) * 165;
                  return (
                    <g key={temp}>
                      <line x1="45" x2="480" y1={y} y2={y} stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
                      <text x="12" y={y + 3} fontSize="10" fill="#64748b" className="font-mono">{temp}°C</text>
                    </g>
                  );
                })}

                {/* Critical heat threshold line at 38°C */}
                {(() => {
                  const y38 = 185 - ((38 - 25) / 25) * 165;
                  return (
                    <g>
                      <line x1="45" x2="480" y1={y38} y2={y38} stroke="#f87171" strokeWidth="1" strokeDasharray="4 2" />
                      <text x="360" y={y38 - 4} fontSize="9" fill="#dc2626" fontWeight="bold">38°C Heat Threshold</text>
                    </g>
                  );
                })()}

                {/* Linear regression trendline (when valid) */}
                {regression && (() => {
                  const x1 = 45 + ((regression.minX + 0.1) / 0.8) * 430;
                  const x2 = 45 + ((regression.maxX + 0.1) / 0.8) * 430;
                  const y1Val = regression.slope * regression.minX + regression.intercept;
                  const y2Val = regression.slope * regression.maxX + regression.intercept;
                  const y1 = Math.max(15, Math.min(185, 185 - ((y1Val - 25) / 25) * 165));
                  const y2 = Math.max(15, Math.min(185, 185 - ((y2Val - 25) / 25) * 165));
                  return (
                    <line
                      x1={x1}
                      x2={x2}
                      y1={y1}
                      y2={y2}
                      stroke="#0f766e"
                      strokeWidth="1.75"
                      strokeDasharray="5 3"
                    />
                  );
                })()}

                {/* Scatter Points */}
                {validWards.map((w) => {
                  if (w.lst === null || w.ndvi === null) return null;
                  const cx = 45 + ((w.ndvi + 0.1) / 0.8) * 430;
                  const cy = Math.max(15, Math.min(185, 185 - ((w.lst - 25) / 25) * 165));
                  const isHovered = scatterHoveredWard?.id === w.id;
                  const isSelected = selectedWardId === w.id;

                  return (
                    <circle
                      key={w.id}
                      cx={cx}
                      cy={cy}
                      r={isHovered || isSelected ? 5.5 : 3.5}
                      fill={isSelected ? '#0f3d2e' : w.lst >= 38 ? '#cb3335' : '#166534'}
                      opacity={isHovered || isSelected ? 1 : 0.65}
                      stroke={isSelected ? '#ffffff' : 'none'}
                      strokeWidth={1.5}
                      className="cursor-pointer transition-all duration-150"
                      onMouseEnter={() => setScatterHoveredWard(w)}
                      onMouseLeave={() => setScatterHoveredWard(null)}
                      onClick={() => onSelectWard(w.id)}
                    >
                      <title>{`${w.name} (${w.zone}): LST ${w.lst}°C, NDVI ${w.ndvi}`}</title>
                    </circle>
                  );
                })}

                {/* X-axis labels */}
                <text x="45" y="205" fontSize="10" fill="#64748b">−0.1 (Sparse)</text>
                <text x="240" y="205" fontSize="10" fill="#64748b" textAnchor="middle">NDVI Canopy Density</text>
                <text x="475" y="205" fontSize="10" fill="#64748b" textAnchor="end">0.7 (Dense)</text>
              </svg>

              {/* Point Inspector Badge */}
              {scatterHoveredWard && (
                <div className="absolute top-2 right-2 bg-slate-900/90 backdrop-blur-xs text-white p-2 rounded-lg text-[10px] pointer-events-none z-10 shadow-lg">
                  <div className="font-bold text-emerald-400">{scatterHoveredWard.name} ({scatterHoveredWard.zone})</div>
                  <div>LST: <span className="font-semibold">{scatterHoveredWard.lst}°C</span> · NDVI: <span className="font-semibold">{scatterHoveredWard.ndvi}</span></div>
                </div>
              )}
            </div>
          </div>

          {/* 4-Question Analytical Interpretation Card */}
          <div className="mt-5 p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5 text-xs text-slate-600">
            <div className="font-bold text-slate-900 text-[11px] flex items-center gap-1.5 text-emerald-900">
              <Info size={13} className="text-emerald-700" />
              <span>Analytical Breakdown</span>
            </div>
            <div>
              <strong className="text-slate-800">1. Measured:</strong> Scatter distribution of vegetation canopy (NDVI) versus surface temperature (LST).
            </div>
            <div>
              <strong className="text-slate-800">2. Importance:</strong> Quantifies the empirical cooling benefit of urban vegetation in Chennai's humid tropical climate.
            </div>
            <div>
              <strong className="text-slate-800">3. Indication:</strong>{' '}
              {regression
                ? regression.r <= -0.1
                  ? `Observed negative correlation (r = ${regression.r.toFixed(2)}): wards with lower NDVI tend to exhibit higher surface temperatures (correlation only, not causation).`
                  : regression.r >= 0.1
                  ? `Observed positive correlation (r = ${regression.r.toFixed(2)}) within this subset (correlation only, not causation).`
                  : `Weak linear correlation (r = ${regression.r.toFixed(2)}) within this subset.`
                : 'Insufficient data or zero variance in the selected filter to compute Pearson correlation.'}
            </div>
            <div>
              <strong className="text-slate-800">4. Decision:</strong> Urban forestry grants should be directed preferentially to the low-NDVI, high-LST upper-left quadrant.
            </div>
          </div>
        </div>

      </div>

      {/* Row 2: Zone-by-Zone Aggregate Breakdown */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Administrative Zone Heat Profiles <span className="text-xs font-medium text-slate-500">(City-Wide Reference)</span>
            </h3>
            <p className="text-xs text-slate-500">
              City-wide comparison across all 15 Chennai Corporation Zones (unfiltered reference; population is synthetic unless imported)
            </p>
          </div>
          <div className="text-xs text-slate-500 font-medium">
            15 Corporation Zones
          </div>
        </div>

        {/* Zone Table */}
        <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-semibold text-slate-600">
              <tr>
                <th className="py-2.5 px-4">Corporation Zone</th>
                <th className="py-2.5 px-4">Wards</th>
                <th className="py-2.5 px-4">Mean LST (°C)</th>
                <th className="py-2.5 px-4">Mean NDVI</th>
                <th className="py-2.5 px-4">Mean NDBI</th>
                <th className="py-2.5 px-4">Total Population</th>
                <th className="py-2.5 px-4">High-Risk Wards</th>
                <th className="py-2.5 px-4">Population &gt;38°C</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {zoneSummaries.map((zs) => (
                <tr key={zs.zone} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-4 font-bold text-slate-900">
                    {zs.zone}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">
                    {zs.wardCount}
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-amber-900">
                    {zs.meanLst ? `${zs.meanLst.toFixed(1)} °C` : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-emerald-800">
                    {zs.meanNdvi ? zs.meanNdvi.toFixed(3) : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700">
                    {zs.meanNdbi ? zs.meanNdbi.toFixed(3) : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700">
                    {fmt(zs.totalPopulation)}
                  </td>
                  <td className="py-2.5 px-4">
                    {zs.highRiskCount > 0 ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                        {zs.highRiskCount} wards
                      </span>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-rose-900">
                    {fmt(zs.exposedPopulation)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 3: Unsupervised K-Means Ward Clustering & Full Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">
                All Chennai Wards: Full Spatial & Risk Inventory
              </h3>
              {clusters && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                  K-Means Clustered (k=3)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Filter by zone or search by ward number to inspect baseline metrics and unsupervised cluster assignments
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCalculateClusters}
              disabled={isClustering}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-semibold transition-colors disabled:opacity-50"
            >
              <Sparkles size={14} />
              <span>{isClustering ? 'Computing K-Means...' : 'Run K-Means Clustering'}</span>
            </button>

            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search wards..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 w-40 sm:w-52"
              />
            </div>
          </div>
        </div>

        {/* Scrollable Table */}
        <div className="max-h-[500px] overflow-y-auto border border-slate-200/80 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 sticky top-0 border-b border-slate-200/80 text-[11px] font-semibold text-slate-600 z-10">
              <tr>
                <th className="py-2.5 px-4">Ward ID / Name</th>
                <th className="py-2.5 px-4">Corporation Zone</th>
                <th className="py-2.5 px-4">Area (km²)</th>
                <th className="py-2.5 px-4">LST (°C)</th>
                <th className="py-2.5 px-4">NDVI</th>
                <th className="py-2.5 px-4">NDBI</th>
                <th className="py-2.5 px-4">Population</th>
                <th className="py-2.5 px-4">Heat-Risk</th>
                {clusters && <th className="py-2.5 px-4">Cluster Typology</th>}
                <th className="py-2.5 px-4 text-right">Map View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTableWards.map((w) => {
                const clusterId = clusters?.[w.id];
                const clusterName = clusterId === 0
                  ? 'Hotspot'
                  : clusterId === 1
                  ? 'Moderate Urban'
                  : clusterId === 2
                  ? 'Vegetated / Coastal'
                  : '—';

                return (
                  <tr
                    key={w.id}
                    onClick={() => onSelectWard(w.id)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-4 font-bold text-slate-900">
                      {w.name}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {w.zone}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 font-mono">
                      {w.area_km2.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-amber-900">
                      {fmtValue(w.lst, 1, '°C')}
                    </td>
                    <td className="py-2.5 px-4 text-emerald-800">
                      {fmtValue(w.ndvi, 2)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">
                      {fmtValue(w.ndbi, 2)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">
                      {fmt(w.population)}
                    </td>
                    <td className="py-2.5 px-4">
                      <RiskBadge level={w.risk_level} />
                    </td>
                    {clusters && (
                      <td className="py-2.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          clusterId === 0
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : clusterId === 1
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          {clusterName}
                        </span>
                      </td>
                    )}
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectWard(w.id);
                          onNavigateTab('explore');
                        }}
                        className="text-emerald-800 hover:text-emerald-950 font-semibold text-xs"
                      >
                        Inspect on Map →
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

