import React from 'react';
import { 
  Leaf, 
  Map as MapIcon, 
  BarChart3, 
  SlidersHorizontal, 
  ScanLine, 
  Database, 
  ArrowUpRight,
  Sun,
  X,
  Compass
} from 'lucide-react';
import type { Tab } from '../types';

interface SidebarProps {
  currentTab: Tab;
  onSelectTab: (tab: Tab) => void;
  regionView: 'chennai' | 'tamilnadu';
  onSelectRegionView: (view: 'chennai' | 'tamilnadu') => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  currentTab,
  onSelectTab,
  regionView,
  onSelectRegionView,
  mobileOpen,
  onCloseMobile
}: SidebarProps) {
  const navItems: { id: Tab; label: string; icon: typeof Leaf; description: string }[] = [
    { 
      id: 'explore', 
      label: 'Heat Explorer', 
      icon: MapIcon,
      description: 'GIS ward maps & thermal layers'
    },
    { 
      id: 'analytics', 
      label: 'City Analytics', 
      icon: BarChart3,
      description: 'Distributions & zone profiles'
    },
    { 
      id: 'simulate', 
      label: 'What-If Simulator', 
      icon: SlidersHorizontal,
      description: 'Ward cooling & scenario plans'
    },
    { 
      id: 'optimize', 
      label: 'Cooling Optimizer', 
      icon: ScanLine,
      description: 'OR-Tools budget allocation'
    },
    { 
      id: 'data', 
      label: 'Data & Methodology', 
      icon: Database,
      description: 'Landsat pipeline & imports'
    }
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-2xs z-40 md:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside className={`
        fixed top-0 bottom-0 left-0 w-64 bg-slate-900 text-slate-100 z-50 flex flex-col border-r border-slate-800
        transition-transform duration-200 ease-in-out md:translate-x-0
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Brand header */}
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-lg shadow-emerald-950/40">
              <Leaf size={22} className="stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-extrabold text-lg tracking-tight text-white">NIZHAL</span>
                <span className="text-xs font-semibold text-emerald-400">நிழல்</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              </div>
              <div className="text-[10px] font-semibold tracking-wider text-emerald-400/90 uppercase leading-tight">
                Urban Heat Intelligence Platform
              </div>
            </div>
          </div>
          
          <button 
            type="button"
            onClick={onCloseMobile} 
            className="md:hidden text-slate-400 hover:text-white p-1"
          >
            <X size={20} />
          </button>
        </div>

        {/* Territory / Scope */}
        <div className="px-5 py-3.5 bg-slate-950/40 border-b border-slate-800/60 space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-md bg-slate-800 text-slate-400">
              <Compass size={15} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-200 truncate">
                {regionView === 'chennai' ? 'Greater Chennai Corp.' : 'Tamil Nadu Overview'}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {regionView === 'chennai' ? 'Chennai · 200 Wards Active' : 'Chennai Pilot + 9 Planned'}
              </div>
            </div>
            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-900/50 text-emerald-300 border border-emerald-700/50">
              TN
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectRegionView(regionView === 'chennai' ? 'tamilnadu' : 'chennai');
              onCloseMobile();
            }}
            className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-[10px] font-semibold text-emerald-300 transition-colors flex items-center justify-between"
          >
            <span>{regionView === 'chennai' ? 'Tamil Nadu Expansion Map' : 'Open Chennai 200-Ward Pilot'}</span>
            <ArrowUpRight size={12} />
          </button>
        </div>

        {/* Navigation list */}
        <div className="px-3 py-4 flex-1 overflow-y-auto space-y-1">
          <div className="px-3 pb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Intelligence Modules
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
                  isActive
                    ? 'bg-emerald-600/20 text-emerald-300 font-semibold border border-emerald-500/30 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${isActive ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'}`}>
                  <Icon size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium leading-none mb-1 text-inherit">{item.label}</div>
                  <div className="text-[10px] text-slate-400 truncate">{item.description}</div>
                </div>
                {isActive && <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-sm" />}
              </button>
            );
          })}
        </div>

        {/* Action card */}
        <div className="p-4 m-3 rounded-2xl bg-gradient-to-br from-emerald-950/70 via-slate-900 to-teal-950/70 border border-emerald-800/40">
          <div className="flex items-center gap-2 text-emerald-400 mb-2">
            <Sun size={16} className="text-amber-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider">Decision Support</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-snug mb-3">
            Simulate or optimize urban cooling investments across high-heat wards.
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectTab('optimize');
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs transition-colors shadow-sm"
          >
            <span>Run Budget Optimizer</span>
            <ArrowUpRight size={14} />
          </button>
        </div>

        {/* Product Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800/80 bg-slate-950/60 text-[10px] text-slate-400">
          <div className="font-semibold text-slate-300 tracking-wider uppercase mb-0.5">
            NIZHAL <span className="text-emerald-400 font-normal">| நிழல்</span>
          </div>
          <div className="text-slate-400 text-[10px] leading-snug">
            Urban Heat Intelligence Platform
          </div>
        </div>
      </aside>
    </>
  );
}

