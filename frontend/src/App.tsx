import React, { useState, useEffect } from 'react';
import { 
  Thermometer, 
  Map as MapIcon, 
  Users, 
  Leaf, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Loader2,
  Sparkles,
  Info
} from 'lucide-react';
import type { Tab, Dataset, Allocation, Result, Recommendation, SavedScenario, Kind, WardIntelligence } from './types';
import { api } from './api';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { StatCard } from './components/StatCard';
import { HowItWorksModal } from './components/HowItWorksModal';
import { HeatExplorer } from './components/HeatExplorer';
import { CityAnalytics } from './components/CityAnalytics';
import { WhatIfSimulator } from './components/WhatIfSimulator';
import { CoolingOptimizer } from './components/CoolingOptimizer';
import { DataMethodology } from './components/DataMethodology';
import { TamilNaduOverview } from './components/TamilNaduOverview';
import { fmt } from './utils';

export function App() {
  const [regionView, setRegionView] = useState<'chennai' | 'tamilnadu'>('chennai');
  const [tab, setTab] = useState<Tab>('explore');
  const [mode, setMode] = useState<'demo' | 'observed'>('demo');
  const [modeReady, setModeReady] = useState<boolean>(false);
  const [observedAvailable, setObservedAvailable] = useState<boolean>(false);
  const [data, setData] = useState<Dataset | null>(null);
  const [isSlowLoading, setIsSlowLoading] = useState<boolean>(false);
  const [loadFailed, setLoadFailed] = useState<boolean>(false);
  const [retryToken, setRetryToken] = useState<number>(0);
  const [selectedWardId, setSelectedWardId] = useState<string>('119');
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [wardIntelligence, setWardIntelligence] = useState<WardIntelligence | null>(null);
  
  // Scenarios and Simulation
  const [plan, setPlan] = useState<Allocation[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);
  
  // Analytics Clusters
  const [clusters, setClusters] = useState<Record<string, number> | null>(null);
  const [isClustering, setIsClustering] = useState<boolean>(false);

  // Modals & Feedback
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);
  const [busyMessage, setBusyMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Initial Health check to determine mode before fetching ward data
  useEffect(() => {
    let active = true;
    setLoadFailed(false);
    setErrorMessage('');

    api.getHealth()
      .then((h) => {
        if (!active) return;
        setObservedAvailable(h.observed_available);
        setMode(h.observed_available ? 'observed' : 'demo');
        setModeReady(true);
      })
      .catch((e) => {
        if (!active) return;
        setLoadFailed(true);
        setErrorMessage(e.message || 'Failed to connect to NIZHAL backend');
      });

    return () => {
      active = false;
    };
  }, [retryToken]);

  // Show cold-start hint if initial load takes more than 4 seconds
  useEffect(() => {
    if (data || loadFailed) {
      setIsSlowLoading(false);
      return;
    }
    const timer = setTimeout(() => setIsSlowLoading(true), 4000);
    return () => clearTimeout(timer);
  }, [data, loadFailed, mode, retryToken]);

  // Load dataset only after health check determines initial mode
  useEffect(() => {
    if (!modeReady) return;
    let active = true;
    setData(null);
    setLoadFailed(false);
    setErrorMessage('');
    
    api.getWards(mode)
      .then((d) => {
        if (active) {
          setData(d);
        }
      })
      .catch((e) => {
        if (active) {
          setLoadFailed(true);
          setErrorMessage(`Failed to load ward dataset: ${e.message}`);
        }
      });

    // Reset temporary scenario and cluster states on mode change
    setPlan([]);
    setResult(null);
    setClusters(null);

    return () => {
      active = false;
    };
  }, [mode, modeReady, retryToken]);

  // Load ward recommendations and intelligence when selected ward or mode changes
  useEffect(() => {
    if (!modeReady || !selectedWardId) return;
    let active = true;
    setRecommendations([]);
    setWardIntelligence(null);
    
    api.getRecommendations(selectedWardId, mode)
      .then((res) => {
        if (active) {
          setRecommendations(res.recommendations);
        }
      })
      .catch(() => {
        if (active) setRecommendations([]);
      });

    api.getWardIntelligence(selectedWardId, mode)
      .then((intel) => {
        if (active) {
          setWardIntelligence(intel);
        }
      })
      .catch(() => {
        if (active) setWardIntelligence(null);
      });

    return () => {
      active = false;
    };
  }, [selectedWardId, mode, modeReady]);

  // Load saved database scenarios once backend is ready
  useEffect(() => {
    if (!modeReady) return;
    api.getScenarios()
      .then((scs) => setSavedScenarios(scs))
      .catch(() => {});
  }, [modeReady]);

  // Auto-dismiss toast after 4.5 seconds
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(''), 4500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Helper runner with busy indicators and error handling
  const runAction = async (msg: string, fn: () => Promise<void>) => {
    setBusyMessage(msg);
    setErrorMessage('');
    try {
      await fn();
    } catch (e) {
      setErrorMessage((e as Error).message);
    } finally {
      setBusyMessage('');
    }
  };

  // Simulation handler
  const handleSimulatePlan = async (allocations: Allocation[]) => {
    await runAction('Simulating scenario', async () => {
      const res = await api.simulate(mode, allocations);
      setPlan(allocations);
      setResult(res);
      setToastMessage('Cooling scenario updated');
    });
  };

  // Scenario save handler
  const handleSaveScenario = async (name: string) => {
    await runAction('Saving scenario', async () => {
      await api.saveScenario(name, mode, plan);
      const scs = await api.getScenarios();
      setSavedScenarios(scs);
      setToastMessage(`Scenario "${name}" saved to database`);
    });
  };

  // Scenario load handler
  const handleLoadScenario = async (scenario: SavedScenario) => {
    if (scenario.payload.mode !== mode) {
      setErrorMessage(`Please switch to ${scenario.payload.mode} data mode before loading this scenario.`);
      return;
    }
    await runAction('Loading scenario', async () => {
      await handleSimulatePlan(scenario.payload.allocations);
      setToastMessage(`Loaded scenario: ${scenario.name}`);
    });
  };

  // Scenario delete handler
  const handleDeleteScenario = async (id: string) => {
    await runAction('Deleting scenario', async () => {
      await api.deleteScenario(id);
      const scs = await api.getScenarios();
      setSavedScenarios(scs);
      setToastMessage('Scenario deleted');
    });
  };

  // Optimization handler
  const handleRunOptimization = async (payload: {
    mode: 'demo' | 'observed';
    budget_lakh: number;
    kinds: Kind[];
    ward_ids?: string[] | null;
    equity?: boolean;
  }) => {
    setBusyMessage('Solving optimization with OR-Tools');
    setErrorMessage('');
    try {
      const res = await api.optimize(payload);
      setPlan(res.allocations);
      setResult(res.result);
      setToastMessage(`Optimization complete: ${res.status}`);
      return res;
    } catch (e) {
      setErrorMessage((e as Error).message);
      throw e;
    } finally {
      setBusyMessage('');
    }
  };

  // Transfer optimized plan to simulator
  const handleTransferToSimulator = (allocations: Allocation[]) => {
    setPlan(allocations);
    setTab('simulate');
    setToastMessage('Optimized allocation loaded into Simulator');
  };

  // Calculate K-Means clusters
  const handleCalculateClusters = async () => {
    setIsClustering(true);
    await runAction('Calculating K-Means clusters', async () => {
      const res = await api.getClusters(mode);
      setClusters(res.wards);
      setToastMessage('K-Means unsupervised clustering complete');
    });
    setIsClustering(false);
  };

  // Export PDF Report
  const handleExportPdf = async () => {
    await runAction('Generating executive PDF report', async () => {
      await api.downloadPdfReport(mode, plan);
      setToastMessage('Executive PDF report downloaded');
    });
  };

  // Ingest Population CSV
  const handleImportPopulation = async (file: File, source: string, adminToken?: string) => {
    await runAction('Importing population dataset', async () => {
      const res = await api.importPopulation(file, source, adminToken);
      const updated = await api.getWards(mode);
      setData(updated);
      setPlan([]);
      setResult(null);
      setToastMessage(`Imported ${res.imported} ward population totals`);
    });
  };

  // Ingest Landsat ZIP
  const handleImportLandsat = async (file: File, adminToken?: string) => {
    await runAction('Processing Landsat 8/9 rasters & QA masks', async () => {
      const res = await api.importLandsat(file, adminToken);
      setObservedAvailable(true);
      setMode('observed');
      const updated = await api.getWards('observed');
      setData(updated);
      setPlan([]);
      setResult(null);
      setToastMessage(`Processed ${res.wards_processed} wards from satellite scene`);
    });
  };

  return (
    <div className="min-h-screen bg-slate-50/60 font-sans text-slate-800 flex">
      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={tab}
        onSelectTab={(nextTab) => {
          setTab(nextTab);
          setRegionView('chennai');
        }}
        regionView={regionView}
        onSelectRegionView={setRegionView}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 md:ml-64 flex flex-col min-w-0">
        
        {/* Top Header */}
        <Header
          tab={tab}
          regionView={regionView}
          onSelectRegionView={setRegionView}
          selectedWardId={selectedWardId}
          mode={mode}
          setMode={setMode}
          observedAvailable={observedAvailable}
          onOpenGuide={() => setIsGuideOpen(true)}
          onExportPdf={handleExportPdf}
          onToggleMobileNav={() => setMobileNavOpen(!mobileNavOpen)}
          isBusy={!!busyMessage}
        />

        {/* Global Error Banner */}
        {errorMessage && (
          <div className="mx-4 sm:mx-8 mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3 shadow-xs animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage('')}
              className="text-rose-500 hover:text-rose-700"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Global Toast */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-emerald-900 text-white text-xs flex items-center gap-2.5 shadow-xl border border-emerald-700/80 animate-in slide-in-from-bottom-3 duration-200">
            <CheckCircle2 size={16} className="text-emerald-300 shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
        )}

        {/* Busy Status Bar */}
        {busyMessage && (
          <div className="fixed bottom-6 left-6 z-50 px-4 py-2.5 rounded-xl bg-white/95 backdrop-blur-md text-slate-700 text-xs flex items-center gap-2.5 shadow-lg border border-slate-200">
            <Loader2 size={15} className="animate-spin text-emerald-700 shrink-0" />
            <span className="font-semibold">{busyMessage}...</span>
          </div>
        )}

        {/* Page Content Container */}
        <main className="flex-1 p-4 sm:p-8 space-y-6 max-w-7xl w-full mx-auto">
          {regionView === 'tamilnadu' ? (
            <TamilNaduOverview onOpenChennai={() => setRegionView('chennai')} />
          ) : (
            <>
              {/* Provenance Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-emerald-50/60 border border-emerald-200/60 rounded-xl px-4 py-2.5 text-xs text-emerald-900">
            <div className="flex items-center gap-2">
              <Info size={14} className="text-emerald-700 shrink-0" />
              <span>
                {mode === 'observed' ? (
                  <>
                    <strong className="text-emerald-950">USGS Landsat 8 Observed (satellite metrics only):</strong> Scene {data?.metadata.scene_id || 'LC08'} ({data?.metadata.date || '2025-03-15'}) · Clear pixel QA filtered.{' '}
                    {data?.metadata.population_status !== 'User-imported ward totals' && (
                      <span className="text-purple-900 font-medium">
                        Population values are modeled/synthetic estimates, not verified Census population counts.
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <strong className="text-amber-950">Demo Scenario:</strong> Seeded synthetic environmental baseline for repeatable evaluation.{' '}
                    {data?.metadata.population_status !== 'User-imported ward totals' && (
                      <span className="text-purple-900 font-medium">
                        Population values are modeled/synthetic estimates, not verified Census population counts.
                      </span>
                    )}
                  </>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTab('data')}
              className="text-emerald-800 hover:text-emerald-950 font-bold hover:underline self-start sm:self-auto text-[11px]"
            >
              Inspect Data Lineage →
            </button>
          </div>

          {/* Loading / Unavailable State if dataset not ready */}
          {!data ? (
            loadFailed ? (
              <div className="py-20 flex flex-col items-center justify-center text-center gap-3 bg-white rounded-2xl border border-rose-200 p-8 shadow-xs">
                <AlertCircle size={32} className="text-rose-600" />
                <div className="text-sm font-bold text-slate-800">
                  Backend Server Unavailable
                </div>
                <p className="text-xs text-slate-500 max-w-md">
                  Could not reach the NIZHAL API after retrying. Please verify the backend service is running and try again.
                </p>
                <button
                  type="button"
                  onClick={() => setRetryToken((t) => t + 1)}
                  className="mt-1 px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold transition-colors"
                >
                  Retry Connection
                </button>
              </div>
            ) : (
              <div className="py-24 flex flex-col items-center justify-center text-slate-400 gap-3">
                <Loader2 size={32} className="animate-spin text-emerald-700" />
                <div className="text-sm font-semibold text-slate-600">
                  {isSlowLoading ? 'Waking backend server...' : 'Loading Chennai 200-Ward GeoJSON & Thermal Data...'}
                </div>
                {isSlowLoading && (
                  <p className="text-xs text-slate-400 max-w-sm text-center">
                    The backend may be starting up from sleep. Retrying automatically if needed.
                  </p>
                )}
              </div>
            )
          ) : (
            <>
              {/* Top 4 KPI Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  label="Mean Surface Temp (LST)"
                  value={data.summary.mean_lst.toFixed(1)}
                  unit="°C"
                  detail="Area-weighted across valid wards"
                  icon={Thermometer}
                  colorScheme="amber"
                  tooltip="Radiative skin temperature from Landsat Band 10 thermal infrared sensor, scaled to Celsius."
                />
                <StatCard
                  label="High-Risk Wards"
                  value={String(data.summary.high_risk_wards)}
                  unit={`/ ${data.summary.wards} wards`}
                  detail="Planning risk score ≥ 65 / 100"
                  icon={MapIcon}
                  colorScheme="rose"
                  tooltip="Wards in top priority tier requiring immediate municipal shading and cooling interventions."
                />
                <StatCard
                  label="Exposed Population"
                  value={(data.summary.exposed_population / 100000).toFixed(2)}
                  unit="Lakh"
                  detail={
                    data.metadata.population_status !== 'User-imported ward totals'
                      ? 'Modeled/synthetic estimate (not Census)'
                      : 'Residents in wards where LST ≥ 38°C'
                  }
                  icon={Users}
                  colorScheme="purple"
                  tooltip={
                    data.metadata.population_status !== 'User-imported ward totals'
                      ? 'Population values are modeled/synthetic estimates, not verified Census population counts. Summed across wards with LST ≥ 38°C.'
                      : 'Imported ward population residing in wards with mean LST ≥ 38°C.'
                  }
                />
                <StatCard
                  label="Mean Vegetation Index"
                  value={data.summary.mean_ndvi.toFixed(2)}
                  unit="NDVI"
                  detail="Canopy density index (−1 to +1)"
                  icon={Leaf}
                  colorScheme="emerald"
                  tooltip="Normalized Difference Vegetation Index measuring chlorophyll health and shade canopy."
                />
              </div>

              {/* Active Tab View */}
              {tab === 'explore' && (
                <HeatExplorer
                  data={data}
                  mode={mode}
                  selectedWardId={selectedWardId}
                  onSelectWard={setSelectedWardId}
                  recommendations={recommendations}
                  wardIntelligence={wardIntelligence}
                  onNavigateTab={setTab}
                />
              )}

              {tab === 'analytics' && (
                <CityAnalytics
                  data={data}
                  mode={mode}
                  selectedWardId={selectedWardId}
                  onSelectWard={setSelectedWardId}
                  clusters={clusters}
                  onCalculateClusters={handleCalculateClusters}
                  isClustering={isClustering}
                  onNavigateTab={setTab}
                />
              )}

              {tab === 'simulate' && (
                <WhatIfSimulator
                  data={data}
                  mode={mode}
                  selectedWardId={selectedWardId}
                  onSelectWard={setSelectedWardId}
                  recommendations={recommendations}
                  plan={plan}
                  result={result}
                  onSimulatePlan={handleSimulatePlan}
                  savedScenarios={savedScenarios}
                  onSaveScenario={handleSaveScenario}
                  onLoadScenario={handleLoadScenario}
                  onDeleteScenario={handleDeleteScenario}
                  isBusy={!!busyMessage}
                />
              )}

              {tab === 'optimize' && (
                <CoolingOptimizer
                  data={data}
                  mode={mode}
                  selectedWardId={selectedWardId}
                  onSelectWard={setSelectedWardId}
                  onRunOptimization={handleRunOptimization}
                  onTransferToSimulator={handleTransferToSimulator}
                  isBusy={!!busyMessage}
                />
              )}

              {tab === 'data' && (
                <DataMethodology
                  data={data}
                  mode={mode}
                  onSetMode={setMode}
                  observedAvailable={observedAvailable}
                  onImportPopulation={handleImportPopulation}
                  onImportLandsat={handleImportLandsat}
                  onExportPdf={handleExportPdf}
                  isBusy={!!busyMessage}
                />
              )}
            </>
          )}
            </>
          )}

          {/* Footer */}
          <footer className="pt-8 pb-4 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>NIZHAL (நிழல்) · Urban Heat Intelligence Platform (Chennai 200-Ward Pilot)</span>
            </div>
            <div className="flex items-center gap-4">
              <span>DataMeet CC BY 4.0</span>
              <span>USGS Landsat 8/9</span>
              <span>Urban Heat Resilience</span>
            </div>
          </footer>

        </main>
      </div>

      {/* "How Does This Work?" Modal */}
      <HowItWorksModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />
    </div>
  );
}

