import { TreePine, Home, Flower2, GitFork } from 'lucide-react';
import type { Kind, MetricType } from './types';

export const INTERVENTIONS: Record<Kind, {
  label: string;
  cost_lakh: number;
  baseEffect: number;
  unit: string;
  maturityYears: number;
  icon: typeof TreePine;
  description: string;
  implementationDetail: string;
}> = {
  trees: {
    label: 'Tree Plantation',
    cost_lakh: 6,
    baseEffect: 0.16,
    unit: '100 native saplings',
    maturityYears: 5,
    icon: TreePine,
    description: 'Adds vegetative canopy, shading pavement, reducing sensible heat flux and providing evapotranspirative cooling.',
    implementationDetail: 'Focus on hardy native species (Neem, Pongamia, Indian Beech). Requires irrigation and 3-year survival maintenance.'
  },
  roofs: {
    label: 'Cool Roof Coatings',
    cost_lakh: 8,
    baseEffect: 0.20,
    unit: '1,000 m² high-albedo coating',
    maturityYears: 1,
    icon: Home,
    description: 'Reflective membrane/paint with solar reflectance index (SRI) ≥ 78 to reject incident solar radiation from roof surfaces.',
    implementationDetail: 'Rapid deployment with immediate single-season cooling benefits. Suitable for dense residential and commercial flat roofs.'
  },
  parks: {
    label: 'Pocket Parks & Micro-Greens',
    cost_lakh: 18,
    baseEffect: 0.28,
    unit: '1,000 m² community park',
    maturityYears: 3,
    icon: Flower2,
    description: 'Small vegetated public spaces combining dense shade trees, permeable pavers, and shrub layers to form micro-cooling oases.',
    implementationDetail: 'Requires vacant land verification, municipal clearances, drip irrigation, and community co-management.'
  },
  corridors: {
    label: 'Green Shaded Corridors',
    cost_lakh: 12,
    baseEffect: 0.22,
    unit: '500 m roadside shaded stretch',
    maturityYears: 5,
    icon: GitFork,
    description: 'Linear street tree canopies and shaded pedestrian/cyclist corridors along busy transport arteries.',
    implementationDetail: 'Requires coordination with Greater Chennai Corporation (GCC) road engineering and underground utility mapping.'
  }
};

export const KINDS: Kind[] = ['trees', 'roofs', 'parks', 'corridors'];

export const METRIC_CONFIG: Record<MetricType, {
  label: string;
  unit: string;
  shortDesc: string;
  min: number;
  max: number;
  format: (v: number | null) => string;
  palette: string[];
  explanation: string;
}> = {
  lst: {
    label: 'Land Surface Temperature (LST)',
    unit: '°C',
    shortDesc: 'Thermal radiative skin temperature from Landsat Band 10',
    min: 28,
    max: 46,
    format: (v) => v === null ? '—' : `${v.toFixed(1)} °C`,
    palette: ['#fde08f', '#fca35d', '#ee6d41', '#cb3335', '#8a1834'],
    explanation: 'Land Surface Temperature measures the radiometric warmth of the urban ground, roofs, and pavements. It is distinct from ambient air temperature and highlights severe surface heat concentration.'
  },
  ndvi: {
    label: 'Vegetation Index (NDVI)',
    unit: 'NDVI',
    shortDesc: 'Normalized Difference Vegetation Index (−1 to +1)',
    min: -0.1,
    max: 0.7,
    format: (v) => v === null ? '—' : v.toFixed(3),
    palette: ['#ede8ca', '#b7d4aa', '#7eb88c', '#398b64', '#17513b'],
    explanation: 'NDVI measures canopy density and chlorophyll health using red and near-infrared reflectance. Values above 0.3 indicate moderate-to-dense canopy cover.'
  },
  ndbi: {
    label: 'Built-Up Index (NDBI)',
    unit: 'NDBI',
    shortDesc: 'Normalized Difference Built-Up Index (−1 to +1)',
    min: -0.3,
    max: 0.5,
    format: (v) => v === null ? '—' : v.toFixed(3),
    palette: ['#dfede4', '#b8c9d0', '#889eb2', '#586b8c', '#313e61'],
    explanation: 'NDBI differentiates impervious built-up infrastructure (concrete, asphalt, steel) from bare soil and water using SWIR and NIR bands.'
  },
  risk: {
    label: 'Heat-Risk Priority Index',
    unit: 'Score / 100',
    shortDesc: 'Multicriteria index (65% LST + 20% Veg Deficit + 15% NDBI)',
    min: 0,
    max: 100,
    format: (v) => v === null ? '—' : `${Math.round(v)} / 100`,
    palette: ['#d7ebd8', '#f8e9a1', '#f6b26b', '#e06666', '#990000'],
    explanation: 'Composite urban planning index synthesizing thermal intensity, canopy deficit, and impervious built concentration to prioritize municipal cooling investments.'
  },
  population: {
    label: 'Population Exposure Proxy',
    unit: 'people per ward',
    shortDesc: 'Ward population exposed to localized urban heat',
    min: 0,
    max: 220000,
    format: (v) => v === null ? '—' : new Intl.NumberFormat('en-IN').format(v),
    palette: ['#eae6f5', '#c8bfe7', '#a193d2', '#7b68be', '#4e3391'],
    explanation: 'Ward population estimates are used to weight interventions by human exposure, ensuring cooling interventions maximize public health benefit.'
  }
};

export const BASEMAPS = [
  {
    id: 'osm',
    label: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors'
  },
  {
    id: 'satellite',
    label: 'Esri Satellite Imagery',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles © Esri — Source: Esri, i-cubed, USDA, USGS'
  }
] as const;

export const BUDGET_PRESETS = [25, 50, 100, 250, 500, 1000];

