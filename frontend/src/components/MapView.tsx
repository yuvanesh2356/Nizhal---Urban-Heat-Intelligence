import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, Layers, Info, Map as MapIcon, Globe } from 'lucide-react';
import type { Dataset, Ward, MetricType, BasemapType } from '../types';
import { METRIC_CONFIG, BASEMAPS } from '../constants';
import { getMetricColor } from '../utils';

interface MapViewProps {
  data: Dataset;
  metric: MetricType;
  selectedWardId: string;
  onSelectWard: (id: string) => void;
}

export function MapView({ data, metric, selectedWardId, onSelectWard }: MapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const geojsonLayerRef = useRef<L.GeoJSON | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const keyboardSelectedWardIdRef = useRef<string | null>(null);

  const [activeBasemap, setActiveBasemap] = useState<BasemapType>('osm');
  const [showBasemapPicker, setShowBasemapPicker] = useState(false);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Create map centered on Chennai
    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: true
    }).setView([13.045, 80.22], 11);

    mapInstanceRef.current = map;

    // Add zoom control at bottom-right
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Initial Tile Layer (OpenStreetMap default, no API key required)
    const baseConfig = BASEMAPS.find(b => b.id === 'osm') || BASEMAPS[0];
    const tiles = L.tileLayer(baseConfig.url, {
      attribution: baseConfig.attribution,
      maxZoom: 18
    }).addTo(map);
    tileLayerRef.current = tiles;

    // Handle container resize
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Handle Basemap Switch
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const baseConfig = BASEMAPS.find(b => b.id === activeBasemap) || BASEMAPS[0];

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    tileLayerRef.current = L.tileLayer(baseConfig.url, {
      attribution: baseConfig.attribution,
      maxZoom: 18,
      errorTileUrl: 'https://tile.openstreetmap.org/0/0/0.png'
    }).addTo(mapInstanceRef.current);

    // Ensure geojson stays on top of tiles
    geojsonLayerRef.current?.bringToFront();
  }, [activeBasemap]);

  // Update GeoJSON Layer when data, metric, or selection changes
  useEffect(() => {
    if (!mapInstanceRef.current || !data) return;

    if (geojsonLayerRef.current) {
      geojsonLayerRef.current.remove();
    }

    const geoLayer = L.geoJSON(data as unknown as GeoJSON.FeatureCollection, {
      attribution: 'Boundaries: <a href="https://github.com/datameet/Municipal_Spatial_Data" target="_blank" rel="noreferrer">DataMeet India</a> (CC BY 4.0)',
      style: (feature) => {
        const p = feature?.properties as Ward;
        const isSelected = p?.id === selectedWardId;
        return {
          color: isSelected ? '#0f3d2e' : '#ffffff',
          weight: isSelected ? 3.0 : 0.8,
          fillColor: getMetricColor(p, metric),
          fillOpacity: activeBasemap === 'satellite' ? 0.65 : 0.82,
          opacity: 1
        };
      },
      onEachFeature: (feature, layer) => {
        const p = feature.properties as Ward;
        const metricVal = p[metric as keyof Ward];
        const config = METRIC_CONFIG[metric];
        const valFormatted = metricVal !== null && metricVal !== undefined
          ? `${metricVal} ${metric === 'lst' ? '°C' : ''}`
          : 'Insufficient data';

        // Tooltip
        layer.bindTooltip(
          `<div class="font-sans text-xs">
            <div class="font-bold text-slate-900">${p.name} · ${p.zone}</div>
            <div class="text-slate-600 mt-0.5">
              <span class="font-semibold text-emerald-800">${config.label}:</span> ${valFormatted}
            </div>
            <div class="text-[10px] text-slate-400 mt-0.5">Click to inspect ward</div>
          </div>`,
          { sticky: true, className: 'nizhal-leaflet-tooltip' }
        );

        // Click & keyboard accessibility handlers
        layer.on({
          add: () => {
            const pathLayer = layer as L.Path;
            const el = pathLayer.getElement?.();
            if (el) {
              el.setAttribute('tabindex', '0');
              el.setAttribute('role', 'button');
              el.setAttribute('aria-label', `${p.name}, ${p.zone}, ${config.label}: ${valFormatted}`);
              el.addEventListener('focus', () => {
                if (p.id !== selectedWardId) {
                  pathLayer.setStyle({ weight: 2.0, color: '#164e3f' });
                  pathLayer.bringToFront();
                }
                pathLayer.openTooltip();
              });
              el.addEventListener('blur', () => {
                if (p.id !== selectedWardId) {
                  pathLayer.setStyle({ weight: 0.8, color: '#ffffff' });
                }
                pathLayer.closeTooltip();
              });
              el.addEventListener('keydown', (evt: Event) => {
                const ke = evt as KeyboardEvent;
                if (ke.key === 'Enter' || ke.key === ' ') {
                  ke.preventDefault();
                  keyboardSelectedWardIdRef.current = p.id;
                  onSelectWard(p.id);
                }
              });
              if (keyboardSelectedWardIdRef.current === p.id) {
                keyboardSelectedWardIdRef.current = null;
                (el as unknown as { focus?: (opts?: FocusOptions) => void }).focus?.({ preventScroll: true });
              }
            }
          },
          click: () => onSelectWard(p.id),
          mouseover: (e) => {
            const target = e.target;
            if (p.id !== selectedWardId) {
              target.setStyle({ weight: 2.0, color: '#164e3f' });
              target.bringToFront();
            }
          },
          mouseout: (e) => {
            const target = e.target;
            if (p.id !== selectedWardId) {
              target.setStyle({ weight: 0.8, color: '#ffffff' });
            }
          }
        });
      }
    }).addTo(mapInstanceRef.current);

    geojsonLayerRef.current = geoLayer;
  }, [data, metric, selectedWardId, activeBasemap, onSelectWard]);

  // Fit bounds to Chennai
  const handleFitBounds = () => {
    if (geojsonLayerRef.current && mapInstanceRef.current) {
      mapInstanceRef.current.fitBounds(geojsonLayerRef.current.getBounds(), {
        padding: [30, 30]
      });
    }
  };

  const metricInfo = METRIC_CONFIG[metric];

  return (
    <div className="relative w-full h-[460px] sm:h-[540px] rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm bg-slate-100">
      {/* Leaflet container */}
      <div ref={mapContainerRef} className="absolute inset-0 z-0" />

      {/* Top Left: Ward Boundary Badge */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm text-xs font-semibold text-slate-700">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span>CHENNAI · 200 WARDS</span>
      </div>

      {/* Top Right Controls: Basemap picker & Fit bounds */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
        {/* Basemap Picker */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowBasemapPicker(!showBasemapPicker)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/95 backdrop-blur-md hover:bg-white text-slate-700 hover:text-slate-900 rounded-lg border border-slate-200 shadow-sm text-xs font-medium transition-colors"
            title="Change Basemap Style"
          >
            <Globe size={14} className="text-emerald-700" />
            <span>{activeBasemap === 'osm' ? 'OpenStreetMap' : 'Esri Satellite'}</span>
          </button>

          {showBasemapPicker && (
            <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 z-20 animate-in fade-in duration-100">
              <div className="text-[10px] font-bold text-slate-400 px-2 py-1 uppercase tracking-wider">
                Select Base Map
              </div>
              {BASEMAPS.map((bm) => (
                <button
                  key={bm.id}
                  type="button"
                  onClick={() => {
                    setActiveBasemap(bm.id as BasemapType);
                    setShowBasemapPicker(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 text-xs rounded-lg flex items-center justify-between transition-colors ${
                    activeBasemap === bm.id
                      ? 'bg-emerald-50 text-emerald-800 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{bm.label}</span>
                  {activeBasemap === bm.id && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Fit Bounds Button */}
        <button
          type="button"
          onClick={handleFitBounds}
          className="p-2 bg-white/95 backdrop-blur-md hover:bg-white text-slate-700 hover:text-slate-900 rounded-lg border border-slate-200 shadow-sm transition-colors"
          title="Fit Chennai Ward Boundaries"
        >
          <LocateFixed size={16} />
        </button>
      </div>

      {/* Sea label for Bay of Bengal (hidden on narrow screens to avoid tooltip overlap) */}
      <div className="hidden md:block absolute right-6 top-1/2 -translate-y-1/2 z-[1] pointer-events-none text-slate-400/75 font-serif italic text-xs tracking-[0.25em] text-center select-none">
        BAY OF<br />BENGAL
      </div>

      {/* Bottom Left: Interactive Legend */}
      <div className="absolute bottom-4 left-4 z-10 bg-white/95 backdrop-blur-md p-3.5 rounded-xl border border-slate-200/90 shadow-md max-w-[240px] text-xs">
        <div className="font-semibold text-slate-800 text-[11px]">
          {metricInfo.label}
        </div>
        <div className="text-[10px] text-slate-500 mb-1.5">
          Unit: {metricInfo.unit}
        </div>
        {metric === 'population' && data.metadata.population_status !== 'User-imported ward totals' && (
          <div className="text-[10px] text-purple-800 bg-purple-50 border border-purple-200/70 rounded px-1.5 py-0.5 mb-1.5">
            Modeled/synthetic estimates, not verified Census counts
          </div>
        )}

        {/* Color Gradient Bar */}
        <div 
          className="h-2 rounded-full w-full mb-1 border border-slate-200/60"
          style={{
            background: `linear-gradient(to right, ${metricInfo.palette.join(', ')})`
          }}
        />

        {/* Min / Max Labels */}
        <div className="flex justify-between text-[10px] text-slate-500 font-medium mb-1.5">
          <span>{metricInfo.format(metricInfo.min)}</span>
          <span>{metricInfo.format(metricInfo.max)}{metric === 'lst' ? '+' : ''}</span>
        </div>

        {/* Missing data indicator */}
        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 pt-1.5 border-t border-slate-100">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#a8b4b0]" />
          <span>Gray = Insufficient pixel coverage</span>
        </div>
      </div>
    </div>
  );
}

