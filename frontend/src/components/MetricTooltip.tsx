import React, { useState } from 'react';
import { Info } from 'lucide-react';

export function MetricTooltip({ title, explanation }: { title: string; explanation: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-flex items-center ml-1">
      <button
        type="button"
        className="text-slate-400 hover:text-slate-600 transition-colors p-0.5 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(!open)}
        aria-label={`Learn more about ${title}`}
      >
        <Info size={13} />
      </button>

      {open && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2.5 bg-slate-900 text-slate-100 text-xs rounded-lg shadow-xl z-50 pointer-events-none border border-slate-700 animate-in fade-in duration-150">
          <div className="font-semibold text-emerald-300 mb-1">{title}</div>
          <div className="text-slate-300 text-[11px] leading-relaxed">{explanation}</div>
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-900" />
        </div>
      )}
    </div>
  );
}

