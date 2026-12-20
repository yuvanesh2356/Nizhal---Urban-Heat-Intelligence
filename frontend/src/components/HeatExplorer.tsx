import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Layers, 
  ArrowRight, 
  Thermometer, 
  Leaf, 
  Building2, 
  Users, 
  Sparkles,
  SlidersHorizontal,
  ChevronRight,
  TrendingUp,
  MapPin,
  CheckCircle2
} from 'lucide-react';
import type { Dataset, Ward, MetricType, Tab, Recommendation, WardIntelligence, Kind } from '../types';
import { METRIC_CONFIG, INTERVENTIONS } from '../constants';
import { fmt, fmtValue } from '../utils';
import { MapView } from './MapView';
import { RiskBadge } from './RiskBadge';
import { MetricTooltip } from './MetricTooltip';

interface HeatExplorerProps {
  data: Dataset;
  mode: 'demo' | 'observed';
  selectedWardId: string;
  onSelectWard: (id: string) => void;
  recommendations: Recommendation[];
  wardIntelligence: WardIntelligence | null;
  onNavigateTab: (tab: Tab) => void;
}

export function HeatExplorer({
  data,
  mode,
  selectedWardId,
  onSelectWard,
  recommendations,
  wardIntelligence,
  onNavigateTab
}: HeatExplorerProps) {
  const [metric, setMetric] = useState<MetricType>('lst');
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | 'high' | 'elevated' | 'moderate'>('all');

  const selectedWard = useMemo(() => {
    return data.features.find(f => f.properties.id === selectedWardId)?.properties;
  }, [data, selectedWardId]);

  // Filtered wards for table & quick selection
  const filteredWards = useMemo(() => {
    return data.features
      .map(f => f.properties)
      .filter(w => {
        const matchesQuery = 
          w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          w.zone.toLowerCase().includes(searchQuery.toLowerCase()) ||
          w.id.includes(searchQuery);

        if (!matchesQuery) return false;

        if (riskFilter === 'high') return (w.risk || 0) >= 65;
        if (riskFilter === 'elevated') return (w.risk || 0) >= 45 && (w.risk || 0) < 65;
        if (riskFilter === 'moderate') return (w.risk || 0) < 45 && w.risk !== null;
        return true;
      })
      .sort((a, b) => (b.risk ?? -1) - (a.risk ?? -1));
  }, [data, searchQuery, riskFilter]);

  const topRecommendation = recommendations[0];

  return (
    <div className="space-y-6">
      {/* Metric Selector Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(['lst', 'ndvi', 'ndbi', 'risk', 'population'] as MetricType[]).map((m) => {
            const config = METRIC_CONFIG[m];
            const isSelected = metric === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{config.label.split('(')[0].trim()}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-500 font-medium px-2">
          Viewing: <span className="font-bold text-slate-800">{METRIC_CONFIG[metric].label}</span>
        </div>
      </div>

      {/* Main Grid: Map & Ward Inspector Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Map Panel (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <MapView
            data={data}
            metric={metric}
            selectedWardId={selectedWardId}
            onSelectWard={onSelectWard}
          />
          <div className="flex items-center justify-between px-2 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Showing {data.summary.valid_wards} of {data.summary.wards} wards with valid satellite coverage
            </span>
            <span className="text-slate-400">Click any ward polygon to inspect details</span>
          </div>
        </div>

        {/* Ward Inspector Scorecard (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {selectedWard ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between">
              <div>
                {/* Ward Header */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 uppercase tracking-wider">
                    <MapPin size={14} />
                    <span>Ward Inspector</span>
                  </div>
                  <RiskBadge level={selectedWard.risk_level} />
                </div>

                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                  {selectedWard.name}
                </h2>
                <p className="text-xs text-slate-500 mb-4">
                  Zone: <strong className="text-slate-700">{selectedWard.zone}</strong> · Area: <strong className="text-slate-700">{selectedWard.area_km2.toFixed(2)} km²</strong>
                </p>

                {/* Primary Temperature Readout */}
                <div className="bg-gradient-to-br from-amber-50 to-orange-50/60 border border-amber-200/60 rounded-xl p-4 mb-4">
                  <div className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider mb-1 flex items-center justify-between">
                    <span>Land Surface Temperature (LST)</span>
                    <Thermometer size={16} className="text-amber-600" />
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl sm:text-4xl font-extrabold text-amber-950">
                      {fmtValue(selectedWard.lst, 1)}
                    </span>
                    <span className="text-base font-semibold text-amber-700">°C</span>
                  </div>
                  <p className="text-[11px] text-amber-800/80 mt-1">
                    {selectedWard.lst !== null && selectedWard.lst !== undefined
                      ? selectedWard.lst >= 40
                        ? 'Severe thermal concentration · high risk of thermal discomfort'
                        : selectedWard.lst >= 37
                        ? 'Elevated surface heat · candidate for cool roofs and shading'
                        : 'Moderate temperature profile relative to Chennai average'
                      : 'Insufficient satellite pixel coverage'}
                  </p>
                </div>

                {/* Sub-Metrics Grid */}
                <div className="grid grid-cols-2 gap-2.5 mb-4">
                  {/* Vegetation (NDVI) */}
                  <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 mb-1">
                      <Leaf size={13} className="text-emerald-600" />
                      <span>Vegetation (NDVI)</span>
                    </div>
                    <div className="text-lg font-bold text-slate-900">
                      {fmtValue(selectedWard.ndvi, 2)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {selectedWard.ndvi !== null && selectedWard.ndvi !== undefined
                        ? selectedWard.ndvi < 0.2
                          ? 'Sparse canopy'
                          : 'Moderate canopy'
                        : 'No vegetation data'}
                    </div>
                  </div>

                  {/* Built-Up (NDBI) */}
                  <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 mb-1">
                      <Building2 size={13} className="text-slate-600" />
                      <span>Built-Up (NDBI)</span>
                    </div>
                    <div className="text-lg font-bold text-slate-900">
                      {fmtValue(selectedWard.ndbi, 2)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {selectedWard.ndbi !== null && selectedWard.ndbi !== undefined
                        ? selectedWard.ndbi > 0.1
                          ? 'Dense concrete/asphalt'
                          : 'Mixed/open'
                        : 'No built-up data'}
                    </div>
                  </div>

                  {/* Population */}
                  <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 mb-1">
                      <Users size={13} className="text-purple-600" />
                      <span>Ward Population</span>
                    </div>
                    <div className="text-lg font-bold text-slate-900">
                      {fmt(selectedWard.population)}
                    </div>
                    <div className="text-[10px] text-slate-500" title={selectedWard.population_source}>
                      {selectedWard.population_source.includes('Synthetic')
                        ? 'Modeled/synthetic estimate (not Census)'
                        : 'Imported total'}
                    </div>
                  </div>

                  {/* Heat Risk Score */}
                  <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 mb-1">
                      <TrendingUp size={13} className="text-rose-600" />
                      <span>Heat-Risk Score</span>
                    </div>
                    <div className="text-lg font-bold text-slate-900">
                      {selectedWard.risk !== null ? `${Math.round(selectedWard.risk)} / 100` : '—'}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Multicriteria formula
                    </div>
                  </div>
                </div>

                {/* Top Recommended Intervention */}
                <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-3.5 mb-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-emerald-900 mb-1">
                    <span className="flex items-center gap-1.5">
                      <Sparkles size={14} className="text-emerald-700" />
                      Recommended Cooling Opportunity
                    </span>
                    <span className="text-[10px] bg-emerald-200/60 text-emerald-800 px-1.5 py-0.5 rounded font-mono">
                      Priority Rank #1
                    </span>
                  </div>

                  {topRecommendation ? (
                    <div>
                      <div className="font-bold text-emerald-950 text-sm mt-1">
                        {topRecommendation.label}
                      </div>
                      <p className="text-xs text-emerald-800/90 mt-1 leading-relaxed">
                        {topRecommendation.reason}
                      </p>
                      <div className="mt-2 text-[11px] text-emerald-800 font-medium flex items-center gap-3">
                        <span>Max Capacity: <strong>{topRecommendation.capacity} units</strong></span>
                        <span>Estimated: <strong>~{topRecommendation.estimated_cooling_per_unit}°C/unit</strong></span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 mt-1">
                      Loading recommendations or insufficient satellite pixel coverage for this ward.
                    </p>
                  )}
                </div>
              </div>

              {/* Action Button: Simulate this ward */}
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigateTab('simulate')}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-xs transition-colors shadow-xs"
                >
                  <SlidersHorizontal size={15} />
                  <span>Simulate Interventions in {selectedWard.name}</span>
                  <ArrowRight size={14} />
                </button>
                <div className="text-center text-[10px] text-slate-400 mt-1.5">
                  {mode === 'demo' ? 'Modeled on synthetic baseline' : `Valid pixel coverage: ${Math.round(selectedWard.coverage * 100)}%`}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
              <MapPin size={32} className="mx-auto text-slate-400 mb-2" />
              <div className="font-semibold text-slate-700">No Ward Selected</div>
              <p className="text-xs text-slate-500 mt-1">
                Click any ward on the Chennai map or select one from the priority table below.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Ward Intelligence Breakdown (Phase 1A/1C) */}
      {wardIntelligence && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <div className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase">
                Ward Intelligence Engine · {wardIntelligence.ward_name} ({wardIntelligence.zone})
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Separated Surface Heat, Exposure & Provisional Screening
              </h3>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-200 self-start sm:self-auto">
              Diagnosis: {wardIntelligence.diagnosis.label}
            </span>
          </div>

          {/* 3 Separate Axes: Heat Indicator, Population Exposure, Diagnosis */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-3.5 rounded-xl border border-amber-200/70 bg-amber-50/40 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-900">
                1. {wardIntelligence.hazard.indicator_type}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-amber-950 font-mono">
                  {wardIntelligence.hazard.heat_norm !== null ? wardIntelligence.hazard.heat_norm.toFixed(3) : '—'}
                </span>
                <span className="text-xs font-semibold text-amber-800">
                  ({wardIntelligence.hazard.band} · {fmtValue(wardIntelligence.hazard.lst_c, 1, '°C')})
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">
                Provisional 28°C/18°C normalization on Landsat skin temperature (LST) only — not ambient air temperature or a direct health-risk measurement.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-purple-200/70 bg-purple-50/40 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-purple-900">
                2. Population Exposure
              </div>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-xl font-extrabold text-purple-950 font-mono">
                  {fmt(wardIntelligence.exposure.total_population)}
                </span>
                <span className="text-xs font-semibold text-purple-800">
                  total · {fmt(wardIntelligence.exposure.population_density_per_km2, 0)}/km²
                </span>
              </div>
              <p className="text-[11px] text-purple-900 font-medium leading-snug">
                {wardIntelligence.exposure.is_synthetic
                  ? 'Modeled/synthetic population estimate (not verified Census counts). Density norm: '
                  : 'User-imported ward population. Density norm: '}
                {wardIntelligence.exposure.exposure_norm.toFixed(3)}.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                3. Provisional Diagnosis & Sources
              </div>
              <p className="text-[11px] text-slate-700 leading-snug">
                {wardIntelligence.diagnosis.explanation}
              </p>
              <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-200/70">
                Sources: {wardIntelligence.diagnosis.data_sources.thermal_and_indices} · {wardIntelligence.diagnosis.data_sources.boundaries}
              </div>
            </div>
          </div>

          {/* Provisional Candidate Screening Table */}
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="text-xs font-bold text-slate-800">
                Provisional Intervention Candidate Screening (Unvalidated Proxy Rules)
              </span>
              <span className="text-[10px] text-slate-500">
                {wardIntelligence.suitability.assumption_note}
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-semibold text-slate-600">
                  <tr>
                    <th className="py-2 px-3">Intervention</th>
                    <th className="py-2 px-3">Screening Status</th>
                    <th className="py-2 px-3">Capacity Proxy</th>
                    <th className="py-2 px-3">Screening Rationale & Data Limits</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(['trees', 'roofs', 'parks', 'corridors'] as Kind[]).map((k) => {
                    const item = wardIntelligence.suitability.interventions[k];
                    const badgeCls =
                      item.screening_status === 'provisional_candidate'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : item.screening_status === 'marginal'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200';
                    const statusLabel =
                      item.screening_status === 'provisional_candidate'
                        ? 'Provisional Candidate'
                        : item.screening_status === 'marginal'
                        ? 'Marginal'
                        : 'Insufficient Evidence';
                    return (
                      <tr key={k} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 font-semibold text-slate-900">{item.label}</td>
                        <td className="py-2 px-3">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${badgeCls}`}>
                            {statusLabel}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-700">{item.capacity_proxy} units</td>
                        <td className="py-2 px-3 text-[11px] text-slate-600">{item.reason}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Ward Ranking & Priority Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Prioritized Chennai Wards
            </h3>
            <p className="text-xs text-slate-500">
              Ranked by composite heat-risk priority score (LST, canopy deficit, built-up intensity)
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Search Box */}
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ward or zone..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 w-44 sm:w-56"
              />
            </div>

            {/* Risk Filter Pills */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
              {(['all', 'high', 'elevated', 'moderate'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setRiskFilter(lvl)}
                  className={`px-2.5 py-1 rounded-md capitalize font-medium transition-all ${
                    riskFilter === lvl
                      ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto border border-slate-200/70 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-semibold text-slate-600">
              <tr>
                <th className="py-2.5 px-4">Ward / Zone</th>
                <th className="py-2.5 px-4">Surface Temp (LST)</th>
                <th className="py-2.5 px-4">Vegetation (NDVI)</th>
                <th className="py-2.5 px-4">Built-Up (NDBI)</th>
                <th className="py-2.5 px-4">Population</th>
                <th className="py-2.5 px-4">Heat-Risk Level</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredWards.slice(0, 10).map((ward) => {
                const isSelected = ward.id === selectedWardId;
                return (
                  <tr
                    key={ward.id}
                    onClick={() => onSelectWard(ward.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-emerald-50/70 font-medium' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-bold text-slate-900">{ward.name}</div>
                      <div className="text-[10px] text-slate-400">{ward.zone} Zone · {ward.area_km2.toFixed(2)} km²</div>
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-amber-900">
                      {fmtValue(ward.lst, 1, '°C')}
                    </td>
                    <td className="py-2.5 px-4 text-emerald-800">
                      {fmtValue(ward.ndvi, 2)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">
                      {fmtValue(ward.ndbi, 2)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">
                      {fmt(ward.population)}
                    </td>
                    <td className="py-2.5 px-4">
                      <RiskBadge level={ward.risk_level} />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectWard(ward.id);
                        }}
                        className="px-2.5 py-1 rounded-md text-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition-colors"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredWards.length === 0 && (
            <div className="p-8 text-center text-slate-500 text-xs">
              No wards match the query "{searchQuery}" and risk filter "{riskFilter}".
            </div>
          )}
        </div>

        {/* Table Footer */}
        <div className="flex items-center justify-between text-xs text-slate-500 mt-3 px-1">
          <span>Showing top {Math.min(10, filteredWards.length)} of {filteredWards.length} matching wards</span>
          <button
            type="button"
            onClick={() => onNavigateTab('analytics')}
            className="flex items-center gap-1 font-semibold text-emerald-800 hover:text-emerald-950"
          >
            <span>View all city analytics & rankings</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

