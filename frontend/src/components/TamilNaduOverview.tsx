import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowRight, CheckCircle2, Clock, Compass, Info, MapPin } from 'lucide-react';

interface TamilNaduOverviewProps {
  onOpenChennai: () => void;
}

interface DistrictLocation {
  id: string;
  district: string;
  ulb: string;
  lat: number;
  lon: number;
  active: boolean;
  statusLabel: string;
}

const TAMIL_NADU_LOCATIONS: DistrictLocation[] = [
  {
    id: 'chennai',
    district: 'Chennai',
    ulb: 'Greater Chennai Corporation (GCC)',
    lat: 13.0827,
    lon: 80.2707,
    active: true,
    statusLabel: 'Active Pilot · 200 Wards Enabled'
  },
  {
    id: 'coimbatore',
    district: 'Coimbatore',
    ulb: 'Coimbatore City Municipal Corporation',
    lat: 11.0168,
    lon: 76.9558,
    active: false,
    statusLabel: 'Expansion planned – data integration pending'
  },
  {
    id: 'madurai',
    district: 'Madurai',
    ulb: 'Madurai City Municipal Corporation',
    lat: 9.9252,
    lon: 78.1198,
    active: false,
    statusLabel: 'Expansion planned – data integration pending'
  },
  {
    id: 'tiruchirappalli',
    district: 'Tiruchirappalli',
    ulb: 'Tiruchirappalli City Municipal Corporation',
    lat: 10.7905,
    lon: 78.7047,
    active: false,
    statusLabel: 'Expansion planned – data integration pending'
  },
  {
    id: 'salem',
    district: 'Salem',
    ulb: 'Salem City Municipal Corporation',
    lat: 11.6643,
    lon: 78.1460,
    active: false,
    statusLabel: 'Expansion planned – data integration pending'
  },
  {
    id: 'tirunelveli',
    district: 'Tirunelveli',
    ulb: 'Tirunelveli City Municipal Corporation',
    lat: 8.7139,
    lon: 77.7567,
    active: false,
    statusLabel: 'Expansion planned – data integration pending'
  },
  {
    id: 'erode',
    district: 'Erode',
    ulb: 'Erode City Municipal Corporation',
    lat: 11.3410,
    lon: 77.7172,
    active: false,
    statusLabel: 'Expansion planned – data integration pending'
  },
  {
    id: 'vellore',
    district: 'Vellore',
    ulb: 'Vellore City Municipal Corporation',
    lat: 12.9165,
    lon: 79.1325,
    active: false,
    statusLabel: 'Expansion planned – data integration pending'
  },
  {
    id: 'thanjavur',
    district: 'Thanjavur',
    ulb: 'Thanjavur City Municipal Corporation',
    lat: 10.7870,
    lon: 79.1378,
    active: false,
    statusLabel: 'Expansion planned – data integration pending'
  },
  {
    id: 'thoothukudi',
    district: 'Thoothukudi',
    ulb: 'Thoothukudi City Municipal Corporation',
    lat: 8.7642,
    lon: 78.1348,
    active: false,
    statusLabel: 'Expansion planned – data integration pending'
  }
];

export function TamilNaduOverview({ onOpenChennai }: TamilNaduOverviewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      attributionControl: true
    }).setView([10.95, 78.65], 7);

    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 16
    }).addTo(map);

    TAMIL_NADU_LOCATIONS.forEach((loc) => {
      const marker = L.circleMarker([loc.lat, loc.lon], {
        radius: loc.active ? 10 : 7,
        color: loc.active ? '#065f46' : '#64748b',
        weight: loc.active ? 3 : 2,
        fillColor: loc.active ? '#10b981' : '#cbd5e1',
        fillOpacity: loc.active ? 0.9 : 0.75
      }).addTo(map);

      marker.bindTooltip(
        `${loc.district} (${loc.ulb}) — ${loc.statusLabel}`,
        { direction: 'top', offset: [0, -6] }
      );

      if (loc.active) {
        marker.on('click', () => onOpenChennai());
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [onOpenChennai]);

  const expansionLocations = TAMIL_NADU_LOCATIONS.filter((l) => !l.active);

  return (
    <div className="space-y-6">
      {/* Statewide Vision vs Operational Pilot Disclosure */}
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Info size={18} className="text-emerald-800 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
              Urban Heat Intelligence Platform · Scope Disclosure
            </div>
            <p className="text-xs text-emerald-900 leading-relaxed">
              Tamil Nadu-wide platform vision; detailed operational implementation currently available for Chennai&apos;s 200 wards.
              No heat scores, ward boundaries, or population estimates are fabricated for pending expansion locations.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenChennai}
          className="shrink-0 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-xs transition-colors shadow-xs"
        >
          <span>Open Chennai 200-Ward Dashboard</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Geographic Hierarchy Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
        <div className="text-[10px] font-bold tracking-wider text-slate-500 uppercase mb-2">
          Platform Geographic Hierarchy
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-semibold border border-slate-200">
            1. State: Tamil Nadu
          </span>
          <span className="text-slate-400">→</span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 font-semibold border border-emerald-200">
            2. District: Chennai (Active Pilot)
          </span>
          <span className="text-slate-400">→</span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 font-semibold border border-emerald-200">
            3. Urban Local Body: Greater Chennai Corporation
          </span>
          <span className="text-slate-400">→</span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 font-semibold border border-emerald-200">
            4. Ward Level: 200 Wards Enabled
          </span>
        </div>
      </div>

      {/* Map + District Directory Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Genuine Point-Marker Overview Map */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Compass size={16} className="text-emerald-700" />
                <span>Tamil Nadu Urban Expansion Overview (Point Locations)</span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Genuine geographic coordinates only; district and ULB polygon boundaries are not fabricated for pending cities.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] shrink-0">
              <span className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-emerald-800 inline-block" />
                Active Pilot
              </span>
              <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300 border border-slate-500 inline-block" />
                Pending
              </span>
            </div>
          </div>

          <div
            ref={mapContainerRef}
            className="w-full h-[380px] sm:h-[440px] rounded-xl overflow-hidden border border-slate-200 z-0"
          />
        </div>

        {/* Active Pilot + Priority Expansion Locations */}
        <div className="lg:col-span-5 space-y-4">
          {/* Active Pilot Card */}
          <div className="bg-white rounded-2xl border-2 border-emerald-600/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-900">
                <CheckCircle2 size={12} />
                Active Operational Pilot
              </span>
              <span className="text-[11px] font-mono text-emerald-800 font-semibold">200 Wards · 15 Zones</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Chennai District</h3>
              <p className="text-xs text-slate-600">Urban Local Body: Greater Chennai Corporation (GCC)</p>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Full Landsat 8 thermal/NDVI/NDBI pipeline, DataMeet 200-ward boundaries, What-If intervention simulator, and OR-Tools cooling optimizer enabled.
            </p>
            <button
              type="button"
              onClick={onOpenChennai}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-xs transition-colors"
            >
              <span>Open Chennai 200-Ward Dashboard</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {/* Priority Expansion Locations List */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Priority Expansion Locations ({expansionLocations.length})
              </h3>
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                Statewide Roadmap
              </span>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 pr-1">
              {expansionLocations.map((loc) => (
                <div key={loc.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <MapPin size={12} className="text-slate-400 shrink-0" />
                      <span>{loc.district}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{loc.ulb}</div>
                    <div className="text-[10px] text-amber-800 font-medium flex items-center gap-1 mt-0.5">
                      <Clock size={10} className="shrink-0" />
                      <span>{loc.statusLabel}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled
                    className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-400 text-[10px] font-semibold border border-slate-200 cursor-not-allowed"
                  >
                    Pending
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
