import React from 'react';
import { Download, ChevronRight, Menu, HelpCircle, Satellite, Sparkles, Layers } from 'lucide-react';
import type { Tab } from '../types';

interface HeaderProps {
  tab: Tab;
  regionView: 'chennai' | 'tamilnadu';
  onSelectRegionView: (view: 'chennai' | 'tamilnadu') => void;
  selectedWardId: string;
  mode: 'demo' | 'observed';
  setMode: (mode: 'demo' | 'observed') => void;
  observedAvailable: boolean;
  onOpenGuide: () => void;
  onExportPdf: () => void;
  onToggleMobileNav: () => void;
  isBusy: boolean;
}

export function Header({
  tab,
  regionView,
  onSelectRegionView,
  selectedWardId,
  mode,
  setMode,
  observedAvailable,
  onOpenGuide,
  onExportPdf,
  onToggleMobileNav,
  isBusy
}: HeaderProps) {
  const tabTitles: Record<Tab, { title: string; subtitle: string }> = {
    explore: {
      title: 'Chennai Heat Explorer',
      subtitle: 'GIS ward boundaries, radiometric surface temperatures & spatial indices'
    },
    analytics: {
      title: 'City-Wide Heat Analytics',
      subtitle: 'Multicriteria distributions, correlations, exposure analysis & zone profiles'
    },
    simulate: {
      title: 'What-If Intervention Simulator',
      subtitle: 'Model localized cooling effects, budget requirements & population benefits'
    },
    optimize: {
      title: 'Budget-Constrained Cooling Optimizer',
      subtitle: 'OR-Tools integer programming for maximum population-weighted thermal relief'
    },
    data: {
      title: 'Data Provenance & Scientific Methodology',
      subtitle: 'USGS Landsat pipeline, transparent formulas, validation & custom ingestion'
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* Left side: Mobile menu toggle + breadcrumb + title */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileNav}
          className="md:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          aria-label="Toggle mobile menu"
        >
          <Menu size={20} />
        </button>

        <div>
          <div className="flex items-center flex-wrap gap-1 text-xs text-slate-500 font-medium mb-0.5">
            <span className="font-semibold text-slate-700">NIZHAL (நிழல்)</span>
            <ChevronRight size={13} className="text-slate-400" />
            <button
              type="button"
              onClick={() => onSelectRegionView('tamilnadu')}
              className={`hover:underline ${regionView === 'tamilnadu' ? 'text-emerald-800 font-semibold' : 'text-slate-600'}`}
            >
              Tamil Nadu
            </button>
            {regionView === 'chennai' ? (
              <>
                <ChevronRight size={13} className="text-slate-400" />
                <span>Chennai</span>
                <ChevronRight size={13} className="text-slate-400" />
                <span className="hidden sm:inline">Greater Chennai Corp.</span>
                <ChevronRight size={13} className="text-slate-400 hidden sm:inline" />
                <span>Ward {selectedWardId}</span>
                <ChevronRight size={13} className="text-slate-400" />
                <span className="text-emerald-800 font-semibold capitalize">{tab}</span>
              </>
            ) : (
              <>
                <ChevronRight size={13} className="text-slate-400" />
                <span className="text-emerald-800 font-semibold">Statewide Expansion Overview</span>
              </>
            )}
          </div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
            {regionView === 'tamilnadu'
              ? 'Urban Heat Intelligence · Tamil Nadu Overview'
              : tabTitles[tab].title}
          </h1>
        </div>
      </div>

      {/* Right side: Data Mode toggle, Guide button, PDF export */}
      <div className="flex items-center flex-wrap gap-2.5">
        {/* Mode switcher pill */}
        <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-medium">
          <button
            type="button"
            onClick={() => setMode('demo')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all ${
              mode === 'demo'
                ? 'bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles size={13} className={mode === 'demo' ? 'text-amber-600' : 'text-slate-400'} />
            <span>Demo Scenario</span>
          </button>

          <button
            type="button"
            onClick={() => observedAvailable && setMode('observed')}
            disabled={!observedAvailable}
            title={observedAvailable ? 'View real Landsat 8 observations' : 'No processed satellite scene available'}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all ${
              mode === 'observed'
                ? 'bg-emerald-800 text-white shadow-xs font-semibold'
                : observedAvailable
                ? 'text-slate-600 hover:text-slate-900'
                : 'text-slate-400 opacity-60 cursor-not-allowed'
            }`}
          >
            <Satellite size={13} className={mode === 'observed' ? 'text-emerald-300' : 'text-slate-400'} />
            <span>Landsat 8 Observed</span>
          </button>
        </div>

        {/* Guide button */}
        <button
          type="button"
          onClick={onOpenGuide}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors shadow-2xs"
        >
          <HelpCircle size={14} className="text-emerald-700" />
          <span className="hidden sm:inline">How It Works</span>
        </button>

        {/* Export PDF Button */}
        <button
          type="button"
          onClick={onExportPdf}
          disabled={isBusy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-medium transition-colors shadow-xs disabled:opacity-50"
        >
          <Download size={14} />
          <span>Export Plan PDF</span>
        </button>
      </div>
    </header>
  );
}

