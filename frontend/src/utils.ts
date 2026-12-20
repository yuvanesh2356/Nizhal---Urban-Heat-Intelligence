import type { Ward, Dataset, ZoneSummary, MetricType } from './types';
import { METRIC_CONFIG } from './constants';

export function fmt(n: number | null | undefined, decimals = 0): string {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals
  }).format(n);
}

export function fmtValue(n: number | null | undefined, decimals = 1, unit = ''): string {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return `${n.toFixed(decimals)}${unit ? ' ' + unit : ''}`;
}

export function fmtLakh(rupeesOrLakh: number): string {
  return `₹${fmt(rupeesOrLakh, 0)} Lakh`;
}

export function getRiskLevel(score: number | null): 'High' | 'Elevated' | 'Moderate' | 'No data' {
  if (score === null || score === undefined) return 'No data';
  if (score >= 65) return 'High';
  if (score >= 45) return 'Elevated';
  return 'Moderate';
}

export function getMetricColor(ward: Ward, metric: MetricType): string {
  const v = ward[metric as keyof Ward] as number | null;
  if (v === null || v === undefined) return '#a8b4b0'; // Muted slate gray for null/unobserved

  const config = METRIC_CONFIG[metric];
  const t = Math.max(0, Math.min(1, (v - config.min) / (config.max - config.min)));
  const palette = config.palette;
  const idx = Math.min(palette.length - 1, Math.floor(t * palette.length));
  return palette[idx];
}

export function calculateZoneSummaries(data: Dataset): ZoneSummary[] {
  const zoneMap = new Map<string, {
    count: number;
    lstSum: number;
    lstArea: number;
    ndviSum: number;
    ndviArea: number;
    ndbiSum: number;
    ndbiArea: number;
    popTotal: number;
    highRisk: number;
    exposedPop: number;
  }>();

  for (const feature of data.features) {
    const p = feature.properties;
    const zone = p.zone || 'Unknown';
    if (!zoneMap.has(zone)) {
      zoneMap.set(zone, {
        count: 0,
        lstSum: 0,
        lstArea: 0,
        ndviSum: 0,
        ndviArea: 0,
        ndbiSum: 0,
        ndbiArea: 0,
        popTotal: 0,
        highRisk: 0,
        exposedPop: 0
      });
    }

    const item = zoneMap.get(zone)!;
    item.count += 1;
    item.popTotal += p.population || 0;

    if (p.lst !== null) {
      item.lstSum += p.lst * p.area_km2;
      item.lstArea += p.area_km2;
    }
    if (p.ndvi !== null) {
      item.ndviSum += p.ndvi * p.area_km2;
      item.ndviArea += p.area_km2;
    }
    if (p.ndbi !== null) {
      item.ndbiSum += p.ndbi * p.area_km2;
      item.ndbiArea += p.area_km2;
    }
    if (p.risk !== null && p.risk >= 65) {
      item.highRisk += 1;
    }
    if (p.lst !== null && p.lst >= 38) {
      item.exposedPop += p.population || 0;
    }
  }

  const summaries: ZoneSummary[] = [];
  for (const [zone, item] of zoneMap.entries()) {
    summaries.push({
      zone,
      wardCount: item.count,
      meanLst: item.lstArea > 0 ? Number((item.lstSum / item.lstArea).toFixed(2)) : 0,
      meanNdvi: item.ndviArea > 0 ? Number((item.ndviSum / item.ndviArea).toFixed(3)) : 0,
      meanNdbi: item.ndbiArea > 0 ? Number((item.ndbiSum / item.ndbiArea).toFixed(3)) : 0,
      totalPopulation: item.popTotal,
      highRiskCount: item.highRisk,
      exposedPopulation: item.exposedPop
    });
  }

  // Sort descending by exposed population
  return summaries.sort((a, b) => b.exposedPopulation - a.exposedPopulation);
}

