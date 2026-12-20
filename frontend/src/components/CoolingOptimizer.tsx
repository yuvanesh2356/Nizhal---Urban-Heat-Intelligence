import React, { useState, useEffect } from 'react';
import { 
  ScanLine, 
  Play, 
  SlidersHorizontal, 
  Check, 
  HelpCircle, 
  Scale, 
  Coins, 
  TrendingDown, 
  Building2, 
  Users, 
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import type { Dataset, Kind, Allocation, Result, Tab, OptimizationResponse, SweepResponse, EquityCompareResponse } from '../types';
import { INTERVENTIONS, KINDS, BUDGET_PRESETS } from '../constants';
import { api } from '../api';
import { fmt, fmtLakh, fmtValue } from '../utils';
import { RiskBadge } from './RiskBadge';

interface CoolingOptimizerProps {
  data: Dataset;
  mode: 'demo' | 'observed';
  selectedWardId: string;
  onSelectWard: (id: string) => void;
  onRunOptimization: (payload: {
    mode: 'demo' | 'observed';
    budget_lakh: number;
    kinds: Kind[];
    ward_ids?: string[] | null;
    equity?: boolean;
  }) => Promise<OptimizationResponse>;
  onTransferToSimulator: (allocations: Allocation[]) => void;
  isBusy: boolean;
}

export function CoolingOptimizer({
  data,
  mode,
  selectedWardId,
  onSelectWard,
  onRunOptimization,
  onTransferToSimulator,
  isBusy
}: CoolingOptimizerProps) {
  const [budget, setBudget] = useState<number>(100);
  const [scope, setScope] = useState<'city' | 'ward'>('city');
  const [equity, setEquity] = useState<boolean>(true);

  const [optResult, setOptResult] = useState<OptimizationResponse | null>(null);
  const [solverStatus, setSolverStatus] = useState<string>('');
  const [optLoading, setOptLoading] = useState<boolean>(false);
  const [optError, setOptError] = useState<string>('');
  const [sweepResult, setSweepResult] = useState<SweepResponse | null>(null);
  const [equityCompareResult, setEquityCompareResult] = useState<EquityCompareResponse | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState<'sweep' | 'equity' | null>(null);
  const [analysisError, setAnalysisError] = useState<string>('');
  const [solvedSnapshot, setSolvedSnapshot] = useState<{
    budget: number;
    scope: 'city' | 'ward';
    wardId: string;
    equity: boolean;
  } | null>(null);

  const isStale = Boolean(
    optResult &&
    solvedSnapshot &&
    (
      solvedSnapshot.budget !== budget ||
      solvedSnapshot.scope !== scope ||
      (scope === 'ward' && solvedSnapshot.wardId !== selectedWardId) ||
      solvedSnapshot.equity !== equity
    )
  );

  // Clear stale optimization results when switching between demo and observed modes
  useEffect(() => {
    setOptResult(null);
    setSolverStatus('');
    setOptError('');
    setSolvedSnapshot(null);
  }, [mode]);

  // Clear optimization error when inputs change
  useEffect(() => {
    setOptError('');
  }, [scope, budget, equity, scope === 'ward' ? selectedWardId : '']);

  // Invalidate budget sweep results when any sweep request parameter changes
  useEffect(() => {
    setSweepResult(null);
    setAnalysisError('');
  }, [mode, scope, equity, scope === 'ward' ? selectedWardId : '']);

  // Invalidate equity comparison results when any comparison request parameter changes
  useEffect(() => {
    setEquityCompareResult(null);
    setAnalysisError('');
  }, [mode, scope, budget, scope === 'ward' ? selectedWardId : '']);

  const selectedWard = data.features.find(f => f.properties.id === selectedWardId)?.properties;

  const handleRunOptimizer = async () => {
    const snapshot = {
      budget,
      scope,
      wardId: selectedWardId,
      equity
    };
    const payload = {
      mode,
      budget_lakh: budget,
      kinds: KINDS,
      ward_ids: scope === 'ward' ? [selectedWardId] : null,
      equity
    };
    setOptLoading(true);
    setOptError('');
    try {
      const res = await onRunOptimization(payload);
      setOptResult(res);
      setSolverStatus(res.status);
      setSolvedSnapshot(snapshot);
    } catch (e) {
      setOptError((e as Error).message || 'Optimization failed');
    } finally {
      setOptLoading(false);
    }
  };

  const handleRunSweep = async () => {
    setAnalysisLoading('sweep');
    setAnalysisError('');
    try {
      const res = await api.optimizeSweep({
        mode,
        budgets_lakh: [25, 50, 100, 200, 400],
        kinds: KINDS,
        ward_ids: scope === 'ward' ? [selectedWardId] : null,
        equity,
        time_limit_sec: 2.0
      });
      setSweepResult(res);
    } catch (e) {
      setAnalysisError((e as Error).message || 'Budget sweep failed');
    } finally {
      setAnalysisLoading(null);
    }
  };

  const handleRunEquityCompare = async () => {
    setAnalysisLoading('equity');
    setAnalysisError('');
    try {
      const res = await api.optimizeEquityCompare({
        mode,
        budget_lakh: budget,
        kinds: KINDS,
        ward_ids: scope === 'ward' ? [selectedWardId] : null
      });
      setEquityCompareResult(res);
    } catch (e) {
      setAnalysisError((e as Error).message || 'Equity comparison failed');
    } finally {
      setAnalysisLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Two-column Layout: Configurator & Allocation Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Column 1: Optimizer Controls (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <div className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase">
              Automatic Allocation Decision Support
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Cooling Budget Optimizer
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              You provide the budget; NIZHAL automatically calculates the intervention allocation using the Google OR-Tools CP-SAT solver.
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Primary city-wide &amp; ward investment planner (custom budgets, ₹25L–₹400L sweep, and equity comparison). Use What-If Simulator to tweak manual quantities.
            </p>
          </div>

          {/* Budget Input & Presets */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 block">
              Available Investment Budget
            </label>
            <div className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus-within:ring-2 focus-within:ring-emerald-500 focus-within:bg-white">
              <span className="text-lg font-bold text-slate-400 pl-1">₹</span>
              <input
                type="number"
                min="0"
                max="50000"
                value={budget}
                onChange={(e) => setBudget(Math.max(0, Number(e.target.value)))}
                className="w-full text-xl font-extrabold text-slate-900 bg-transparent focus:outline-none font-mono"
              />
              <span className="text-xs font-bold text-slate-500 pr-2 whitespace-nowrap">Lakh INR</span>
            </div>

            {/* Presets */}
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              <span className="text-[10px] text-slate-400 mr-1">Presets:</span>
              {BUDGET_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setBudget(p)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                    budget === p
                      ? 'bg-emerald-800 text-white font-bold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  ₹{p}L
                </button>
              ))}
            </div>
          </div>

          {/* Planning Scope */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Planning Scope
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setScope('city')}
                className={`p-2.5 rounded-xl border text-xs text-left transition-all ${
                  scope === 'city'
                    ? 'border-emerald-600 bg-emerald-50/80 text-emerald-950 font-bold shadow-2xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div className="font-bold">Entire City</div>
                <div className="text-[10px] text-slate-500 font-normal">All 200 Chennai wards</div>
              </button>

              <button
                type="button"
                onClick={() => setScope('ward')}
                className={`p-2.5 rounded-xl border text-xs text-left transition-all ${
                  scope === 'ward'
                    ? 'border-emerald-600 bg-emerald-50/80 text-emerald-950 font-bold shadow-2xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div className="font-bold">Selected Ward Only</div>
                <div className="text-[10px] text-slate-500 font-normal truncate">
                  {selectedWard?.name || `Ward ${selectedWardId}`}
                </div>
              </button>
            </div>
            {scope === 'ward' && (
              <div className="pt-1">
                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                  Target Ward for Single-Ward Optimization
                </label>
                <select
                  value={selectedWardId}
                  onChange={(e) => onSelectWard(e.target.value)}
                  className="w-full text-xs font-medium px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {data.features.map((f) => (
                    <option key={f.properties.id} value={f.properties.id}>
                      {f.properties.name} · {f.properties.zone} Zone (LST: {fmtValue(f.properties.lst, 1, '°C')}, Risk: {f.properties.risk !== null && f.properties.risk !== undefined ? Math.round(f.properties.risk) : '—'})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Automatic Intervention Pool (All Supported Types Considered) */}
          <div className="p-3 rounded-xl border border-emerald-200/70 bg-emerald-50/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-950">
                Automatic Intervention Selection
              </span>
              <span className="text-[10px] font-semibold text-emerald-800 bg-white px-2 py-0.5 rounded-full border border-emerald-200">
                All 4 Types Evaluated
              </span>
            </div>
            <p className="text-[11px] text-slate-600 leading-snug">
              The solver automatically chooses wards, intervention types, and unit quantities within capacity bounds:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {KINDS.map((kind) => {
                const item = INTERVENTIONS[kind];
                return (
                  <span
                    key={kind}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-medium text-slate-700"
                  >
                    <span>{item.label}</span>
                    <span className="font-mono text-slate-500">(₹{item.cost_lakh}L)</span>
                  </span>
                );
              })}
            </div>
          </div>

          {/* Equity Weighting Toggle */}
          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={equity}
                onChange={(e) => setEquity(e.target.checked)}
                className="mt-0.5 rounded accent-emerald-700"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  Prioritize Higher-Risk Wards (Equity Weight)
                </span>
                <span className="text-[11px] text-slate-500 leading-snug block">
                  Multiplies population cooling benefit by <code className="bg-slate-200/70 px-1 py-0.5 rounded text-[10px] font-mono">(1 + Risk/100)</code> to prioritize higher-risk wards within the mathematical objective; it does not guarantee social equity.
                </span>
              </div>
            </label>
          </div>

          {optError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              {optError}
            </div>
          )}

          {/* Run Optimizer Button */}
          <button
            type="button"
            onClick={handleRunOptimizer}
            disabled={isBusy || optLoading}
            className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs transition-colors shadow-xs disabled:opacity-50"
          >
            <ScanLine size={16} />
            <span>{optLoading || isBusy ? 'Generating Optimal Cooling Plan...' : 'Generate Optimal Cooling Plan'}</span>
          </button>
        </div>

        {/* Column 2: Allocation Results & Mathematical Explanation (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <div className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase">
                  Optimization Results
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Recommended City Allocation
                </h3>
              </div>

              {solverStatus && (
                <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold ${
                  solverStatus === 'OPTIMAL'
                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    : 'bg-amber-100 text-amber-900 border border-amber-300'
                }`}>
                  Status: {solverStatus}
                </span>
              )}
            </div>

            {optResult && optResult.result ? (
              <div className="space-y-4">
                {isStale && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-medium">
                    Inputs changed since this allocation was solved (showing result for ₹{optResult.budget_lakh}L). Click <strong>Generate Optimal Cooling Plan</strong> to refresh.
                  </div>
                )}
                {/* High-level budget KPIs */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                    <span className="text-[10px] text-slate-500 block">Total Allocated</span>
                    <strong className="text-base font-bold text-slate-900 font-mono">
                      {fmtLakh(optResult.result.cost_lakh)}
                    </strong>
                    <span className="text-[10px] text-emerald-700 block mt-0.5">
                      {Number.isFinite(optResult.budget_lakh) && optResult.budget_lakh > 0
                        ? ((optResult.result.cost_lakh / optResult.budget_lakh) * 100).toFixed(0)
                        : '0'}% utilized
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                    <span className="text-[10px] text-slate-500 block">Unused Budget</span>
                    <strong className="text-base font-bold text-slate-900 font-mono">
                      {fmtLakh(optResult.unspent_lakh)}
                    </strong>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      Discrete unit granularity
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                    <span className="text-[10px] text-slate-500 block">Wards Benefited</span>
                    <strong className="text-base font-bold text-slate-900 font-mono">
                      {optResult.allocations.length} Wards
                    </strong>
                    <span className="text-[10px] text-purple-700 block mt-0.5">
                      {fmt(optResult.result.population_in_selected_wards)} pop
                    </span>
                  </div>
                </div>

                {/* City & Selected-Ward Weighted Cooling Banner */}
                <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] font-semibold text-emerald-800 uppercase block">
                      Selected-Ward Modeled Cooling
                    </span>
                    <span className="text-lg font-extrabold text-emerald-950 font-mono">
                      −{(optResult.result.selected_wards_population_weighted_cooling_c ?? 0).toFixed(4)}°C
                    </span>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-[10px] font-semibold text-emerald-800 uppercase block">
                      Whole-City Weighted Cooling (200 Wards)
                    </span>
                    <span className="text-lg font-extrabold text-emerald-950 font-mono">
                      −{optResult.result.city_population_weighted_cooling_c.toFixed(4)}°C
                    </span>
                  </div>
                </div>

                {/* Ward Breakdown Table */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700">
                    Ward-Level Allocation Breakdown
                  </div>

                  <div className="max-h-56 overflow-y-auto border border-slate-200/80 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-[10px] font-semibold text-slate-600">
                        <tr>
                          <th className="py-2 px-3">Ward</th>
                          <th className="py-2 px-3">Interventions</th>
                          <th className="py-2 px-3">Cost</th>
                          <th className="py-2 px-3">Modeled Δ°C</th>
                          <th className="py-2 px-3">Risk Before → After</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {optResult.allocations.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-4 px-3 text-center text-xs text-slate-500">
                              No interventions allocated within ₹{optResult.budget_lakh}L (minimum discrete intervention unit costs ₹6L for 100 trees). Full budget remains unspent.
                            </td>
                          </tr>
                        ) : (
                          optResult.allocations.map((a) => {
                            const row = optResult.result?.rows.find(r => r.ward_id === a.ward_id);
                            const wardInfo = data.features.find(f => f.properties.id === a.ward_id)?.properties;
                            return (
                              <tr key={a.ward_id} className="hover:bg-slate-50">
                                <td className="py-2 px-3 font-bold text-slate-900">
                                  {wardInfo?.name || `Ward ${a.ward_id}`}
                                  <span className="text-[10px] font-normal text-slate-500 block">{wardInfo?.zone}</span>
                                </td>
                                <td className="py-2 px-3 text-slate-700 text-[11px]">
                                  {KINDS.filter(k => a[k] > 0).map(k => `${a[k]} × ${INTERVENTIONS[k].label}`).join(', ')}
                                </td>
                                <td className="py-2 px-3 font-mono font-semibold text-slate-800">
                                  ₹{row?.cost_lakh}L
                                </td>
                                <td className="py-2 px-3 font-mono font-bold text-emerald-800">
                                  −{row?.cooling_c.toFixed(2)}°C
                                </td>
                                <td className="py-2 px-3 font-mono text-slate-600 text-[11px]">
                                  {row?.risk_before !== null && row?.risk_before !== undefined ? Math.round(row.risk_before) : '—'} → <strong className="text-emerald-800">{row?.risk_after !== null && row?.risk_after !== undefined ? Math.round(row.risk_after) : '—'}</strong>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mathematical Solver Explanation Card */}
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5 text-xs text-slate-600">
                  <div className="font-bold text-slate-900 text-[11px] flex items-center gap-1.5 text-emerald-900">
                    <ShieldCheck size={14} className="text-emerald-700" />
                    <span>Why was this allocation selected?</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Google OR-Tools formulated and solved an Integer Linear Program maximizing total population-weighted thermal relief. It mathematically prioritized interventions with the highest cooling return per rupee (such as cool roofs in dense built wards and shade trees in low-NDVI wards), while strictly adhering to your ₹{optResult.budget_lakh}L budget, physical ward capacity bounds, and the 2.0°C cooling ceiling.
                  </p>
                </div>
              </div>
            ) : optResult && !optResult.result ? (
              <div className="text-center py-10 px-4 bg-amber-50 border border-amber-200 rounded-xl space-y-1.5">
                <div className="font-bold text-amber-900 text-xs">
                  No Feasible Allocation Found (Status: {optResult.status})
                </div>
                <p className="text-[11px] text-amber-800 max-w-sm mx-auto">
                  The solver could not find a feasible cooling plan for the selected scope and budget. Try switching to Entire City or increasing the budget.
                </p>
              </div>
            ) : optLoading ? (
              <div className="text-center py-12 px-4 bg-slate-50 border border-slate-200/70 rounded-xl">
                <ScanLine size={32} className="mx-auto text-emerald-700 animate-pulse mb-2" />
                <div className="font-bold text-slate-700 text-xs">Generating Optimal Cooling Plan...</div>
                <p className="text-[11px] text-slate-500 mt-1 max-w-xs mx-auto">
                  Evaluating eligible wards, capacities, and budget constraints with Google OR-Tools CP-SAT.
                </p>
              </div>
            ) : (
              <div className="text-center py-12 px-4 bg-slate-50 border border-slate-200/70 rounded-xl">
                <ScanLine size={32} className="mx-auto text-slate-400 mb-2" />
                <div className="font-bold text-slate-700 text-xs">Optimizer Ready</div>
                <p className="text-[11px] text-slate-500 mt-1 max-w-xs mx-auto">
                  Set your investment budget and click &ldquo;Generate Optimal Cooling Plan&rdquo; to automatically calculate the intervention allocation.
                </p>
              </div>
            )}
          </div>

          {/* Action: Transfer to Simulator */}
          {optResult && optResult.allocations.length > 0 && (
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Want to fine-tune or save this plan?
              </span>
              <button
                type="button"
                onClick={() => onTransferToSimulator(optResult.allocations)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors shadow-xs"
              >
                <SlidersHorizontal size={14} />
                <span>Open in What-If Simulator</span>
                <ArrowRight size={13} />
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Phase 1C: Budget Sweep & Model-Based Equity Comparison */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase">
              Trade-Off & Prioritization Diagnostics ({scope === 'ward' ? `Ward-Scoped: Ward ${selectedWardId}` : 'City-Wide: 200 Wards'})
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Budget Sweep & Model-Based Equity Comparison
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare diminishing returns across budgets or inspect how model-based risk weighting shifts ward selection.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleRunSweep}
              disabled={analysisLoading !== null || isBusy}
              className="px-3.5 py-2 rounded-xl border border-emerald-700 text-emerald-900 hover:bg-emerald-50 font-semibold text-xs transition-colors disabled:opacity-50"
            >
              {analysisLoading === 'sweep' ? 'Running Budget Sweep...' : 'Run Budget Sweep (₹25L–₹400L)'}
            </button>
            <button
              type="button"
              onClick={handleRunEquityCompare}
              disabled={analysisLoading !== null || isBusy}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors disabled:opacity-50"
            >
              {analysisLoading === 'equity' ? 'Comparing Equity...' : `Compare Equity On/Off (₹${budget}L)`}
            </button>
          </div>
        </div>

        {analysisError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            {analysisError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Budget Sweep Card */}
          <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Budget Sweep (Cost vs. Modeled Cooling)
              </h4>
              {sweepResult && (
                <span className="text-[10px] text-slate-500">
                  {sweepResult.equity ? 'With equity weight' : 'Unweighted'}
                </span>
              )}
            </div>

            {sweepResult ? (
              <div className="space-y-3">
                {/* Inline SVG Cost/Cooling Curve */}
                <svg viewBox="0 0 420 150" className="w-full h-36 bg-white rounded-lg border border-slate-200/70" role="img" aria-label="Budget sweep curve">
                  <line x1="40" x2="395" y1="125" y2="125" stroke="#cbd5e1" strokeWidth="1" />
                  <line x1="40" x2="40" y1="15" y2="125" stroke="#cbd5e1" strokeWidth="1" />
                  {(() => {
                    const validPts = sweepResult.points.filter(p => p.selected_wards_population_weighted_cooling_c !== null);
                    if (validPts.length === 0) return null;
                    const maxB = Math.max(...validPts.map(p => p.budget_lakh), 1);
                    const maxC = Math.max(...validPts.map(p => p.selected_wards_population_weighted_cooling_c ?? 0), 0.01);
                    const coords = validPts.map(p => ({
                      x: 40 + (p.budget_lakh / maxB) * 345,
                      y: 125 - ((p.selected_wards_population_weighted_cooling_c ?? 0) / maxC) * 98,
                      p
                    }));
                    const pathD = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
                    return (
                      <>
                        <path d={pathD} fill="none" stroke="#047857" strokeWidth="2" />
                        {coords.map(({ x, y, p }) => (
                          <g key={p.budget_lakh}>
                            <circle cx={x} cy={y} r="4" fill="#065f46" />
                            <text x={x} y="140" fontSize="9" fill="#475569" textAnchor="middle">₹{p.budget_lakh}L</text>
                          </g>
                        ))}
                        <text x="44" y="24" fontSize="9" fill="#065f46" fontWeight="bold">Selected-Ward ΔLST (max −{maxC.toFixed(3)}°C)</text>
                      </>
                    );
                  })()}
                </svg>

                <div className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-semibold text-slate-600">
                      <tr>
                        <th className="py-1.5 px-2.5">Budget</th>
                        <th className="py-1.5 px-2.5">Cost</th>
                        <th className="py-1.5 px-2.5">Wards</th>
                        <th className="py-1.5 px-2.5">Selected-Ward ΔLST</th>
                        <th className="py-1.5 px-2.5">Whole-City ΔLST</th>
                        <th className="py-1.5 px-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {sweepResult.points.map((pt) => (
                        <tr key={pt.budget_lakh}>
                          <td className="py-1.5 px-2.5 font-bold">₹{pt.budget_lakh}L</td>
                          <td className="py-1.5 px-2.5">{pt.cost_lakh !== null ? `₹${pt.cost_lakh}L` : '—'}</td>
                          <td className="py-1.5 px-2.5">{pt.wards_covered}</td>
                          <td className="py-1.5 px-2.5 text-emerald-800 font-bold">
                            {pt.selected_wards_population_weighted_cooling_c !== null
                              ? `−${pt.selected_wards_population_weighted_cooling_c.toFixed(4)}°C`
                              : '—'}
                          </td>
                          <td className="py-1.5 px-2.5 text-slate-600">
                            {pt.city_population_weighted_cooling_c !== null
                              ? `−${pt.city_population_weighted_cooling_c.toFixed(4)}°C`
                              : '—'}
                          </td>
                          <td className="py-1.5 px-2.5 text-[10px]">{pt.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[10px] text-slate-500">
                  {sweepResult.impact_note} {sweepResult.population_disclosure}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-8 text-center">
                Run Budget Sweep to plot cost vs. modeled cooling and ward coverage across preset budgets.
              </p>
            )}
          </div>

          {/* Equity Comparison Card */}
          <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Model-Based Equity Comparison
              </h4>
              {equityCompareResult && (
                <span className="text-[10px] font-mono text-slate-600">
                  Budget ₹{equityCompareResult.budget_lakh}L
                </span>
              )}
            </div>

            {equityCompareResult ? (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Without Equity Weight</div>
                    <div className="font-mono font-bold text-slate-900">
                      ₹{equityCompareResult.comparison.cost_lakh.without_equity ?? 0}L · {equityCompareResult.comparison.wards_covered.without_equity} wards
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Selected-ward: <strong className="font-mono">−{(equityCompareResult.comparison.selected_wards_population_weighted_cooling_c.without_equity ?? 0).toFixed(4)}°C</strong>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      City-wide: <span className="font-mono">−{(equityCompareResult.comparison.city_population_weighted_cooling_c.without_equity ?? 0).toFixed(4)}°C</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200 space-y-1">
                    <div className="text-[10px] font-bold uppercase text-emerald-800">With Model-Based Equity</div>
                    <div className="font-mono font-bold text-emerald-950">
                      ₹{equityCompareResult.comparison.cost_lakh.with_equity ?? 0}L · {equityCompareResult.comparison.wards_covered.with_equity} wards
                    </div>
                    <div className="text-[11px] text-emerald-900">
                      Selected-ward: <strong className="font-mono">−{(equityCompareResult.comparison.selected_wards_population_weighted_cooling_c.with_equity ?? 0).toFixed(4)}°C</strong>
                    </div>
                    <div className="text-[11px] text-emerald-800">
                      City-wide: <span className="font-mono">−{(equityCompareResult.comparison.city_population_weighted_cooling_c.with_equity ?? 0).toFixed(4)}°C</span>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1.5 text-[11px]">
                  <div>
                    <strong className="text-slate-800">Shared Wards ({equityCompareResult.comparison.wards_covered.common_wards.length}):</strong>{' '}
                    <span className="font-mono text-slate-600">
                      {equityCompareResult.comparison.wards_covered.common_wards.join(', ') || 'None'}
                    </span>
                  </div>
                  <div>
                    <strong className="text-slate-800">Only Without Equity:</strong>{' '}
                    <span className="font-mono text-amber-800">
                      {equityCompareResult.comparison.wards_covered.only_without_equity.join(', ') || 'None'}
                    </span>
                  </div>
                  <div>
                    <strong className="text-slate-800">Shifted To (With Equity):</strong>{' '}
                    <span className="font-mono text-emerald-800 font-semibold">
                      {equityCompareResult.comparison.wards_covered.only_with_equity.join(', ') || 'None'}
                    </span>
                  </div>
                </div>

                <p className="text-[10px] text-slate-500 leading-snug">
                  Model-based prioritization using (1 + Risk/100) — not guaranteed social equity. {equityCompareResult.population_disclosure}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-8 text-center">
                Click Compare Equity On/Off to inspect how model-based risk weighting changes ward selection and cooling metrics.
              </p>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}

