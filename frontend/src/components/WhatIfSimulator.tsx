import React, { useState, useEffect } from 'react';
import { 
  SlidersHorizontal, 
  Play, 
  Bookmark, 
  Trash2, 
  ArrowRight, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingDown, 
  Building2, 
  Clock, 
  Coins, 
  Users, 
  Info,
  X
} from 'lucide-react';
import type { Dataset, Ward, Allocation, Result, Kind, SavedScenario, Recommendation, SweepResponse, SweepPoint } from '../types';
import { INTERVENTIONS, KINDS } from '../constants';
import { api } from '../api';
import { fmt, fmtLakh, fmtValue } from '../utils';
import { RiskBadge } from './RiskBadge';

interface WhatIfSimulatorProps {
  data: Dataset;
  mode: 'demo' | 'observed';
  selectedWardId: string;
  onSelectWard: (id: string) => void;
  recommendations: Recommendation[];
  plan: Allocation[];
  result: Result | null;
  onSimulatePlan: (allocations: Allocation[]) => Promise<void>;
  savedScenarios: SavedScenario[];
  onSaveScenario: (name: string) => Promise<void>;
  onLoadScenario: (scenario: SavedScenario) => Promise<void>;
  onDeleteScenario: (id: string) => Promise<void>;
  isBusy: boolean;
}

export function WhatIfSimulator({
  data,
  mode,
  selectedWardId,
  onSelectWard,
  recommendations,
  plan,
  result,
  onSimulatePlan,
  savedScenarios,
  onSaveScenario,
  onLoadScenario,
  onDeleteScenario,
  isBusy
}: WhatIfSimulatorProps) {
  // Current active allocation for the selected ward
  const existingWardAlloc = plan.find(a => a.ward_id === selectedWardId);
  const [alloc, setAlloc] = useState<Allocation>({
    ward_id: selectedWardId,
    trees: existingWardAlloc?.trees || 0,
    roofs: existingWardAlloc?.roofs || 0,
    parks: existingWardAlloc?.parks || 0,
    corridors: existingWardAlloc?.corridors || 0
  });

  const [scenarioName, setScenarioName] = useState('Chennai Cooling Pilot');
  const [simMode, setSimMode] = useState<'manual' | 'automatic'>('manual');
  const [autoScope, setAutoScope] = useState<'ward' | 'city'>('ward');
  const [autoEquity, setAutoEquity] = useState<boolean>(true);
  const [autoSweep, setAutoSweep] = useState<SweepResponse | null>(null);
  const [autoLoading, setAutoLoading] = useState<boolean>(false);
  const [autoError, setAutoError] = useState<string>('');
  const [selectedAutoBudget, setSelectedAutoBudget] = useState<number | null>(null);

  useEffect(() => {
    setAutoSweep(null);
    setSelectedAutoBudget(null);
    setAutoError('');
  }, [mode, autoScope, selectedWardId, autoEquity]);

  const handleGenerateAutoPlans = async () => {
    setAutoLoading(true);
    setAutoError('');
    try {
      const budgets = autoScope === 'ward' ? [15, 30, 50, 100] : [25, 50, 100, 200];
      const res = await api.optimizeSweep({
        mode,
        budgets_lakh: budgets,
        kinds: KINDS,
        ward_ids: autoScope === 'ward' ? [selectedWardId] : null,
        equity: autoEquity,
        time_limit_sec: 2.0
      });
      setAutoSweep(res);
      setSelectedAutoBudget(res.points.find(p => p.feasible)?.budget_lakh ?? null);
    } catch (e) {
      setAutoError((e as Error).message || 'Failed to generate automatic plans');
    } finally {
      setAutoLoading(false);
    }
  };

  const selectedAutoPoint: SweepPoint | undefined = autoSweep?.points.find(p => p.budget_lakh === selectedAutoBudget);

  // Update allocation state when selected ward or existing plan changes
  useEffect(() => {
    const existing = plan.find(a => a.ward_id === selectedWardId);
    setAlloc({
      ward_id: selectedWardId,
      trees: existing?.trees || 0,
      roofs: existing?.roofs || 0,
      parks: existing?.parks || 0,
      corridors: existing?.corridors || 0
    });
  }, [selectedWardId, plan]);

  const selectedWard = data.features.find(f => f.properties.id === selectedWardId)?.properties;

  const hasAllCapacities = Boolean(
    selectedWard &&
    selectedWard.lst !== null &&
    KINDS.every((k) => {
      const rec = recommendations.find((r) => r.kind === k);
      return rec !== undefined && Number.isFinite(rec.capacity) && rec.capacity > 0;
    })
  );

  // Single-ward active cost calculation
  const wardActiveCost = KINDS.reduce((sum, k) => sum + alloc[k] * INTERVENTIONS[k].cost_lakh, 0);

  // Result row for current ward (if in plan)
  const wardResultRow = result?.rows.find(r => r.ward_id === selectedWardId);

  // Handle adding/updating this ward in the plan
  const handleSimulateWard = async () => {
    if (!hasAllCapacities) return;
    const clampedAlloc: Allocation = {
      ward_id: selectedWardId,
      trees: Math.min(alloc.trees, recommendations.find(r => r.kind === 'trees')?.capacity ?? 0),
      roofs: Math.min(alloc.roofs, recommendations.find(r => r.kind === 'roofs')?.capacity ?? 0),
      parks: Math.min(alloc.parks, recommendations.find(r => r.kind === 'parks')?.capacity ?? 0),
      corridors: Math.min(alloc.corridors, recommendations.find(r => r.kind === 'corridors')?.capacity ?? 0)
    };
    const otherWards = plan.filter(a => a.ward_id !== selectedWardId);
    const updatedPlan = [...otherWards, clampedAlloc];
    await onSimulatePlan(updatedPlan);
  };

  // Remove a ward from the plan
  const handleRemoveWard = async (wardId: string) => {
    const updatedPlan = plan.filter(a => a.ward_id !== wardId);
    await onSimulatePlan(updatedPlan);
  };

  return (
    <div className="space-y-6">
      {/* Simulator Mode Switcher (Manual vs Automatic Budget-Based Optimized Plans) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setSimMode('manual')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              simMode === 'manual' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Manual What-If
          </button>
          <button
            type="button"
            onClick={() => setSimMode('automatic')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              simMode === 'automatic' ? 'bg-emerald-800 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Automatic (Budget-Based Plans)
          </button>
        </div>
        <span className="text-[11px] text-slate-500">
          {simMode === 'manual'
            ? 'Configure custom ward intervention quantities directly.'
            : 'Generates budget-based optimized plans via CP-SAT without overwriting your manual scenario.'}
        </span>
      </div>

      {/* Automatic Budget-Based Optimized Plans Panel */}
      {simMode === 'automatic' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase">
                Automatic What-If · Budget-Based Optimized Plans
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Preset Budget Tiers ({autoScope === 'ward' ? `Ward-Scoped: ${selectedWard?.name || `Ward ${selectedWardId}`}` : 'City-Wide: 200 Wards'})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Solves preset budget tiers so you can load a baseline into Manual What-If for custom tweaking and side-by-side comparison. For custom budgets and full ₹25L–₹400L equity analysis, use Cooling Optimizer.
              </p>
            </div>

            <div className="flex items-center flex-wrap gap-2">
              <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setAutoScope('ward')}
                  className={`px-2.5 py-1 rounded-md font-semibold ${autoScope === 'ward' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'}`}
                >
                  Selected Ward
                </button>
                <button
                  type="button"
                  onClick={() => setAutoScope('city')}
                  className={`px-2.5 py-1 rounded-md font-semibold ${autoScope === 'city' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'}`}
                >
                  City-Wide (200)
                </button>
              </div>

              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoEquity}
                  onChange={(e) => setAutoEquity(e.target.checked)}
                  className="accent-emerald-700"
                />
                <span>Model-based equity weight</span>
              </label>

              <button
                type="button"
                onClick={handleGenerateAutoPlans}
                disabled={autoLoading || isBusy}
                className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-xs transition-colors disabled:opacity-50"
              >
                {autoLoading ? 'Solving Tiers...' : 'Generate Budget-Based Plans'}
              </button>
            </div>
          </div>

          {autoError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              {autoError}
            </div>
          )}

          {autoSweep ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {autoSweep.points.map((pt) => {
                  const isPicked = selectedAutoBudget === pt.budget_lakh;
                  return (
                    <button
                      key={pt.budget_lakh}
                      type="button"
                      onClick={() => setSelectedAutoBudget(pt.budget_lakh)}
                      className={`text-left p-4 rounded-xl border transition-all ${
                        isPicked
                          ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600'
                          : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-slate-900 font-mono">Budget ₹{pt.budget_lakh}L</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                          {pt.status}
                        </span>
                      </div>
                      <div className="text-lg font-extrabold text-emerald-900 font-mono">
                        {pt.selected_wards_population_weighted_cooling_c !== null
                          ? `−${pt.selected_wards_population_weighted_cooling_c.toFixed(3)}°C`
                          : '—'}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Selected-ward modeled ΔLST ({pt.wards_covered} {pt.wards_covered === 1 ? 'ward' : 'wards'})
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1">
                        City-wide weighted: {pt.city_population_weighted_cooling_c !== null ? `−${pt.city_population_weighted_cooling_c.toFixed(4)}°C` : '—'} · Cost: ₹{pt.cost_lakh ?? 0}L
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedAutoPoint && selectedAutoPoint.result && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-slate-100">
                  <div className="lg:col-span-7 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">
                        Selected Plan Breakdown (₹{selectedAutoPoint.budget_lakh}L · {autoScope === 'ward' ? 'Ward-Scoped' : 'City-Wide'})
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await onSimulatePlan(selectedAutoPoint.allocations);
                          if (
                            selectedAutoPoint.allocations.length > 0 &&
                            !selectedAutoPoint.allocations.some(a => a.ward_id === selectedWardId)
                          ) {
                            onSelectWard(selectedAutoPoint.allocations[0].ward_id);
                          }
                          setSimMode('manual');
                        }}
                        disabled={isBusy || selectedAutoPoint.allocations.length === 0}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold disabled:opacity-50"
                      >
                        {plan.length > 0 ? 'Replace Manual Plan with This Tier' : 'Load into Manual Plan'}
                      </button>
                    </div>
                    {plan.length > 0 && (
                      <p className="text-[10px] text-amber-800">
                        Your existing manual scenario ({plan.length} {plan.length === 1 ? 'ward' : 'wards'}, ₹{result?.cost_lakh ?? 0}L) is preserved in Manual mode unless you explicitly click Replace.
                      </p>
                    )}
                    <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-semibold text-slate-600">
                          <tr>
                            <th className="py-2 px-3">Ward</th>
                            <th className="py-2 px-3">Interventions</th>
                            <th className="py-2 px-3">Cost</th>
                            <th className="py-2 px-3">Modeled Δ°C</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selectedAutoPoint.allocations.map((a) => {
                            const row = selectedAutoPoint.result?.rows.find(r => r.ward_id === a.ward_id);
                            return (
                              <tr key={a.ward_id}>
                                <td className="py-2 px-3 font-bold text-slate-900">Ward {a.ward_id}</td>
                                <td className="py-2 px-3 text-[11px] text-slate-700">
                                  {KINDS.filter(k => a[k] > 0).map(k => `${a[k]} × ${INTERVENTIONS[k].label}`).join(', ')}
                                </td>
                                <td className="py-2 px-3 font-mono">₹{row?.cost_lakh ?? 0}L</td>
                                <td className="py-2 px-3 font-mono font-bold text-emerald-800">−{row ? row.cooling_c.toFixed(3) : '0.000'}°C</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Manual vs Automatic Side-by-Side Comparison */}
                  <div className="lg:col-span-5 p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-xs">
                    <div className="font-bold text-slate-900">Manual vs. Budget-Based Plan Comparison</div>
                    <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold text-slate-500 border-b border-slate-200 pb-1">
                      <span>Metric</span>
                      <span>Manual ({plan.length}w)</span>
                      <span>Auto (₹{selectedAutoPoint.budget_lakh}L)</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <span className="text-slate-600">Total Cost</span>
                      <span className="font-mono font-bold">{result ? `₹${result.cost_lakh}L` : '—'}</span>
                      <span className="font-mono font-bold text-emerald-800">₹{selectedAutoPoint.cost_lakh ?? 0}L</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <span className="text-slate-600">Selected-Ward ΔLST</span>
                      <span className="font-mono font-bold">
                        {result?.selected_wards_population_weighted_cooling_c !== undefined
                          ? `−${result.selected_wards_population_weighted_cooling_c.toFixed(4)}°C`
                          : '—'}
                      </span>
                      <span className="font-mono font-bold text-emerald-800">
                        {selectedAutoPoint.selected_wards_population_weighted_cooling_c !== null
                          ? `−${selectedAutoPoint.selected_wards_population_weighted_cooling_c.toFixed(4)}°C`
                          : '—'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <span className="text-slate-600">City-Wide ΔLST</span>
                      <span className="font-mono font-bold">
                        {result ? `−${result.city_population_weighted_cooling_c.toFixed(4)}°C` : '—'}
                      </span>
                      <span className="font-mono font-bold text-emerald-800">
                        {selectedAutoPoint.city_population_weighted_cooling_c !== null
                          ? `−${selectedAutoPoint.city_population_weighted_cooling_c.toFixed(4)}°C`
                          : '—'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-200/70">
                      {autoSweep.impact_note} {autoSweep.population_disclosure}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200/70 text-center text-xs text-slate-500">
              Click <strong>Generate Budget-Based Plans</strong> to solve four preset budget tiers and compare them against your manual scenario.
            </div>
          )}
        </div>
      )}
      
      {/* Simulation Workspace Grid (Manual What-If View) */}
      {simMode === 'manual' && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Column 1: Intervention Designer (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <div className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase">
                Step 1: Configure Ward Interventions
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Design Urban Cooling Interventions
              </h2>
            </div>
            {selectedWard && <RiskBadge level={selectedWard.risk_level} />}
          </div>

          {/* Ward Selector Dropdown */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
              <span>Target Chennai Ward</span>
              <span className="text-[11px] text-slate-400 font-normal">Choose any of the 200 wards</span>
            </label>
            <select
              value={selectedWardId}
              onChange={(e) => onSelectWard(e.target.value)}
              className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {data.features.map(f => (
                <option key={f.properties.id} value={f.properties.id}>
                  {f.properties.name} · {f.properties.zone} Zone (LST: {fmtValue(f.properties.lst, 1, '°C')}, Risk: {f.properties.risk !== null && f.properties.risk !== undefined ? Math.round(f.properties.risk) : '—'})
                </option>
              ))}
            </select>
          </div>

          {/* Ward Baseline Card */}
          {selectedWard && (
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <span className="text-[10px] text-slate-500 block">Baseline LST</span>
                <strong className="text-amber-900 text-sm">{fmtValue(selectedWard.lst, 1, '°C')}</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Canopy (NDVI)</span>
                <strong className="text-emerald-800 text-sm">{fmtValue(selectedWard.ndvi, 2)}</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Ward Population</span>
                <strong className="text-slate-800 text-sm">{fmt(selectedWard.population)}</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Baseline Risk</span>
                <strong className="text-rose-900 text-sm">
                  {selectedWard.risk !== null && selectedWard.risk !== undefined ? `${Math.round(selectedWard.risk)}/100` : '—'}
                </strong>
              </div>
            </div>
          )}

          {/* Capacity Availability Notice */}
          {!hasAllCapacities && (
            <div className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600">
              <Info size={15} className="text-slate-500 shrink-0" />
              <span>
                {selectedWard?.lst === null
                  ? 'Intervention controls are disabled because this ward has insufficient satellite pixel coverage.'
                  : 'Loading ward capacity limits from the backend. Controls will enable once capacity data is ready.'}
              </span>
            </div>
          )}

          {/* 4 Interventions Sliders */}
          <div className="space-y-4 pt-1">
            {KINDS.map((kind) => {
              const item = INTERVENTIONS[kind];
              const rec = recommendations.find(r => r.kind === kind);
              const hasCapacity = rec !== undefined && Number.isFinite(rec.capacity) && rec.capacity > 0;
              const maxCapacity = hasCapacity ? rec.capacity : 0;
              const currentUnits = Math.min(alloc[kind], maxCapacity);
              const Icon = item.icon;

              return (
                <div key={kind} className={`p-3.5 rounded-xl border border-slate-200 bg-white transition-colors ${hasCapacity ? 'hover:border-slate-300' : 'opacity-65'}`}>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-100">
                        <Icon size={18} />
                      </div>
                      <div>
                        <div className="font-bold text-xs text-slate-900">{item.label}</div>
                        <div className="text-[11px] text-slate-500">{item.unit} · ₹{item.cost_lakh} Lakh / unit</div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-extrabold text-emerald-950 font-mono">
                        {currentUnits}
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        ₹{currentUnits * item.cost_lakh} Lakh
                      </span>
                    </div>
                  </div>

                  {/* Slider Control */}
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="0"
                      max={maxCapacity}
                      value={currentUnits}
                      disabled={!hasCapacity}
                      onChange={(e) => setAlloc({ ...alloc, [kind]: Math.min(maxCapacity, Number(e.target.value)) })}
                      className="flex-1 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                    <span className="text-[10px] font-mono font-medium text-slate-500 w-20 text-right">
                      {hasCapacity ? `Max ${maxCapacity} units` : 'Unavailable'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2">
                    <span>Maturity: {item.maturityYears} {item.maturityYears === 1 ? 'year' : 'years'}</span>
                    <span>{item.description.slice(0, 55)}...</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Subtotal & Action Button */}
          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs text-slate-500 block">Total Investment for {selectedWard?.name}</span>
              <span className="text-xl font-bold text-slate-900 font-mono">
                {fmtLakh(wardActiveCost)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSimulateWard}
              disabled={isBusy || !hasAllCapacities}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-xs transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play size={15} />
              <span>Simulate & Add to Scenario</span>
            </button>
          </div>

          {/* Methodology Disclaimer */}
          <div className="flex items-start gap-2 p-3 bg-amber-50/70 border border-amber-200/70 rounded-xl text-[11px] text-amber-800 leading-relaxed">
            <AlertTriangle size={15} className="text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Scientific Assumption:</strong> Cooling effects represent modeled mature surface-temperature reductions (capped at 2.0°C per ward). They are planning benchmarks, not guaranteed air-temperature forecasts.
            </div>
          </div>
        </div>

        {/* Column 2: Scenario Comparison & Plan Manager (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          
          {/* Active Scenario Results Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex-1 flex flex-col justify-between">
            <div>
              <div className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase mb-1">
                Step 2: Model Outcomes & Plan
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-4">
                Scenario Impact Summary
              </h3>

              {result && result.rows.length > 0 ? (
                <div className="space-y-4">
                  {/* City Population-Weighted Cooling Hero */}
                  <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-xl p-4 text-center">
                    <span className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider block mb-1">
                      City Population-Weighted Cooling
                    </span>
                    <div className="flex items-center justify-center gap-1.5 text-3xl font-extrabold text-emerald-950 font-mono">
                      <TrendingDown size={28} className="text-emerald-700" />
                      <span>−{result.city_population_weighted_cooling_c.toFixed(3)}°C</span>
                    </div>
                    <span className="text-[10px] text-emerald-700 mt-1 block">
                      Aggregated across all 200 Chennai wards
                    </span>
                  </div>

                  {/* High-level KPIs */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                      <span className="text-[10px] text-slate-500 block">Total Investment</span>
                      <strong className="text-base font-bold text-slate-900 font-mono">
                        {fmtLakh(result.cost_lakh)}
                      </strong>
                    </div>
                    <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                      <span className="text-[10px] text-slate-500 block">Population in Plan Wards</span>
                      <strong className="text-base font-bold text-slate-900 font-mono">
                        {fmt(result.population_in_selected_wards)}
                      </strong>
                    </div>
                  </div>

                  {/* Ward-by-Ward Allocation List */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>Wards in Scenario ({plan.length})</span>
                      <span className="text-[10px] text-slate-400">Click × to remove</span>
                    </div>

                    <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                      {plan.map((a) => {
                        const row = result.rows.find(r => r.ward_id === a.ward_id);
                        const wardInfo = data.features.find(f => f.properties.id === a.ward_id)?.properties;
                        return (
                          <div
                            key={a.ward_id}
                            className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200/70 text-xs transition-colors"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-slate-900 truncate">
                                {wardInfo?.name || `Ward ${a.ward_id}`} ({wardInfo?.zone || 'Zone'})
                              </div>
                              <div className="text-[10px] text-slate-500 truncate">
                                {KINDS.filter(k => a[k] > 0).map(k => `${a[k]} × ${INTERVENTIONS[k].label}`).join(' · ') || 'No units'}
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0 ml-2">
                              <div className="text-right font-mono">
                                <div className="font-bold text-emerald-800">−{row ? row.cooling_c.toFixed(2) : '0.00'}°C</div>
                                <div className="text-[10px] text-slate-400">₹{row?.cost_lakh || 0}L</div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveWard(a.ward_id)}
                                className="text-slate-400 hover:text-rose-600 p-1"
                                title="Remove ward from scenario"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 px-4 bg-slate-50 border border-slate-200/70 rounded-xl">
                  <SlidersHorizontal size={28} className="mx-auto text-slate-400 mb-2" />
                  <div className="font-bold text-slate-700 text-xs">No Active Scenario</div>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-xs mx-auto">
                    Configure intervention quantities above and click "Simulate & Add to Scenario" to calculate cooling and investment return.
                  </p>
                </div>
              )}
            </div>

            {/* Save Scenario Section */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5 mt-4">
              <label className="text-xs font-semibold text-slate-700 block">
                Save Scenario to Database
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  placeholder="Scenario name..."
                  className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => onSaveScenario(scenarioName)}
                  disabled={isBusy || !plan.length || !scenarioName.trim()}
                  className="px-3.5 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-2xs disabled:opacity-50"
                >
                  <Bookmark size={14} />
                  <span>Save</span>
                </button>
              </div>
            </div>
          </div>

          {/* Saved Scenarios Browser */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Saved Database Scenarios</span>
              <span className="text-slate-400 text-[10px] font-normal">{savedScenarios.length} saved</span>
            </h4>

            {savedScenarios.length > 0 ? (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {savedScenarios.map((sc) => (
                  <div
                    key={sc.id}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200/70 bg-slate-50/70 hover:bg-slate-100 text-xs transition-colors"
                  >
                    <div className="min-w-0 flex-1 cursor-pointer" onClick={() => onLoadScenario(sc)}>
                      <div className="font-bold text-slate-800 truncate">{sc.name}</div>
                      <div className="text-[10px] text-slate-500">
                        {sc.payload.allocations.length} wards · ₹{sc.payload.result.cost_lakh} Lakh ({sc.payload.mode})
                      </div>
                    </div>

                    <div className="flex items-center gap-1 ml-2">
                      <button
                        type="button"
                        onClick={() => onLoadScenario(sc)}
                        className="px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 rounded transition-colors"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteScenario(sc.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                        title="Delete scenario"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[11px] text-slate-400 py-3 text-center">
                No saved scenarios yet. Create and save a cooling plan above.
              </div>
            )}
          </div>

        </div>

      </div>
      )}

    </div>
  );
}

