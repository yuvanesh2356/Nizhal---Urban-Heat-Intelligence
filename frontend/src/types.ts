export type Kind = 'trees' | 'roofs' | 'parks' | 'corridors';
export type Tab = 'explore' | 'analytics' | 'simulate' | 'optimize' | 'data';
export type MetricType = 'lst' | 'ndvi' | 'ndbi' | 'risk' | 'population';
export type BasemapType = 'osm' | 'satellite';

export interface Ward {
  id: string;
  name: string;
  zone: string;
  area_km2: number;
  lst: number | null;
  ndvi: number | null;
  ndbi: number | null;
  risk: number | null;
  risk_level: string;
  population: number;
  coverage: number;
  population_source: string;
  valid_pixels?: number | null;
}

export interface Feature {
  type: 'Feature';
  geometry: GeoJSON.Geometry;
  properties: Ward;
}

export interface Dataset {
  type: 'FeatureCollection';
  features: Feature[];
  metadata: {
    mode: string;
    source: string;
    date: string | null;
    scene_id?: string;
    population_status?: string;
    population_source?: string;
    boundary_source?: string;
    boundary_url?: string;
    [key: string]: string | null | undefined;
  };
  summary: {
    wards: number;
    valid_wards: number;
    mean_lst: number;
    mean_ndvi: number;
    high_risk_wards: number;
    exposed_population: number;
    population: number;
  };
}

export interface Allocation {
  ward_id: string;
  trees: number;
  roofs: number;
  parks: number;
  corridors: number;
}

export interface AllocationRow {
  ward_id: string;
  before: number;
  after: number;
  cooling_c: number;
  cost_lakh: number;
  population: number;
  risk_before?: number | null;
  risk_after?: number | null;
  allocation?: Allocation;
}

export interface Result {
  cost_lakh: number;
  population_in_selected_wards: number;
  city_population_weighted_cooling_c: number;
  selected_wards_population_weighted_cooling_c?: number;
  rows: AllocationRow[];
  disclaimer?: string;
}

export interface OptimizationResponse {
  status: string;
  objective?: string;
  objective_value?: number;
  best_bound?: number;
  budget_lakh: number;
  unspent_lakh: number;
  allocations: Allocation[];
  result: Result | null;
}

export interface Recommendation {
  kind: Kind;
  label: string;
  cost_lakh: number;
  capacity: number;
  effect: number;
  unit: string;
  years: number;
  estimated_cooling_per_unit: number;
  score: number;
  reason: string;
}

export interface SavedScenario {
  id: string;
  name: string;
  payload: {
    mode: string;
    allocations: Allocation[];
    result: Result;
    metadata?: Record<string, string | null>;
  };
  created_at: string;
}

export interface ZoneSummary {
  zone: string;
  wardCount: number;
  meanLst: number;
  meanNdvi: number;
  meanNdbi: number;
  totalPopulation: number;
  highRiskCount: number;
  exposedPopulation: number;
}

export interface WardIntelligence {
  ward_id: string;
  ward_name: string;
  zone: string;
  area_km2: number;
  mode?: 'demo' | 'observed';
  hazard: {
    indicator_type: string;
    heat_norm: number | null;
    lst_c: number | null;
    band: string;
    normalization_parameters: { baseline_c: number; span_c: number; provisional: boolean };
    method: string;
  };
  exposure: {
    total_population: number;
    population_density_per_km2: number;
    exposure_norm: number;
    population_type: 'synthetic' | 'user_imported';
    is_synthetic: boolean;
    label: string;
    normalization_note: string;
    source: string;
  };
  suitability: {
    classification: string;
    interventions: Record<Kind, {
      label: string;
      candidate: boolean;
      screening_status: 'provisional_candidate' | 'marginal' | 'insufficient_evidence';
      capacity_proxy: number;
      reason: string;
    }>;
    provisional_candidates: Kind[];
    insufficient_evidence_kinds: Kind[];
    is_proxy: boolean;
    assumption_note: string;
  };
  diagnosis: {
    category: string;
    label: string;
    diagnostics: {
      veg_deficit: number | null;
      builtup_norm: number | null;
      veg_deficit_median: number;
      builtup_norm_median: number;
      density_median: number;
    };
    data_sources: {
      thermal_and_indices: string;
      boundaries: string;
      population: string;
    };
    explanation: string;
    method: string;
  };
}

export interface SweepPoint {
  budget_lakh: number;
  status: string;
  feasible: boolean;
  cost_lakh: number | null;
  unspent_lakh: number | null;
  wards_covered: number;
  city_population_weighted_cooling_c: number | null;
  selected_wards_population_weighted_cooling_c: number | null;
  objective_value: number | null;
  allocations: Allocation[];
  result: Result | null;
}

export interface SweepResponse {
  mode: 'demo' | 'observed';
  equity: boolean;
  kinds: Kind[];
  ward_ids: string[] | null;
  time_limit_per_run_sec: number;
  points: SweepPoint[];
  impact_note: string;
  population_disclosure: string;
}

export interface EquityCompareResponse {
  mode: 'demo' | 'observed';
  budget_lakh: number;
  without_equity: OptimizationResponse;
  with_equity: OptimizationResponse;
  comparison: {
    cost_lakh: { without_equity: number | null; with_equity: number | null; delta: number | null };
    wards_covered: {
      without_equity: number;
      with_equity: number;
      common_wards: string[];
      only_without_equity: string[];
      only_with_equity: string[];
    };
    city_population_weighted_cooling_c: { without_equity: number | null; with_equity: number | null; delta: number | null };
    selected_wards_population_weighted_cooling_c: { without_equity: number | null; with_equity: number | null; delta: number | null };
    population_in_selected_wards: { without_equity: number | null; with_equity: number | null };
  };
  equity_note: string;
  impact_note: string;
  population_disclosure: string;
}

