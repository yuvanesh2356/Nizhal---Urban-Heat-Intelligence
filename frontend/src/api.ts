import type {
  Dataset,
  Result,
  OptimizationResponse,
  Recommendation,
  SavedScenario,
  Allocation,
  Kind,
  WardIntelligence,
  SweepResponse,
  EquityCompareResponse
} from './types';

export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const RETRYABLE_STATUSES = new Set([502, 503]);

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const canRetry = !options?.method || options.method.toUpperCase() === 'GET';
  const maxAttempts = canRetry ? 3 : 1;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(`${API_BASE}/api${path}`, options);
      if (response.ok) {
        return response.json();
      }
      if (canRetry && RETRYABLE_STATUSES.has(response.status) && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 1500));
        continue;
      }
      const errorData = await response.json().catch(() => ({ detail: 'Request failed' }));
      const message = typeof errorData.detail === 'string' ? errorData.detail : JSON.stringify(errorData.detail);
      throw new Error(message || `HTTP ${response.status}`);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Network error');
      // Retry only on network failures (TypeError from fetch) when method is safe
      const isNetworkError = err instanceof TypeError;
      if (canRetry && isNetworkError && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 1500));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError || new Error('Backend server unavailable');
}

export const api = {
  async getHealth(): Promise<{ status: string; database: string; observed_available: boolean }> {
    return request('/health');
  },

  async getWards(mode: 'demo' | 'observed' = 'demo'): Promise<Dataset> {
    return request<Dataset>(`/wards?mode=${mode}`);
  },

  async getRecommendations(wardId: string, mode: 'demo' | 'observed' = 'demo'): Promise<{ method: string; recommendations: Recommendation[] }> {
    return request(`/wards/${wardId}/recommendations?mode=${mode}`);
  },

  async getWardIntelligence(wardId: string, mode: 'demo' | 'observed' = 'demo'): Promise<WardIntelligence> {
    return request<WardIntelligence>(`/wards/${wardId}/intelligence?mode=${mode}`);
  },

  async simulate(mode: 'demo' | 'observed', allocations: Allocation[]): Promise<Result> {
    return request<Result>('/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, allocations })
    });
  },

  async optimize(payload: {
    mode: 'demo' | 'observed';
    budget_lakh: number;
    kinds: Kind[];
    ward_ids?: string[] | null;
    equity?: boolean;
  }): Promise<OptimizationResponse> {
    return request<OptimizationResponse>('/optimize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  },

  async optimizeSweep(payload: {
    mode: 'demo' | 'observed';
    budgets_lakh: number[];
    kinds: Kind[];
    ward_ids?: string[] | null;
    equity?: boolean;
    time_limit_sec?: number;
  }): Promise<SweepResponse> {
    return request<SweepResponse>('/optimize/sweep', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  },

  async optimizeEquityCompare(payload: {
    mode: 'demo' | 'observed';
    budget_lakh: number;
    kinds: Kind[];
    ward_ids?: string[] | null;
  }): Promise<EquityCompareResponse> {
    return request<EquityCompareResponse>('/optimize/equity-compare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  },

  async getScenarios(): Promise<SavedScenario[]> {
    return request<SavedScenario[]>('/scenarios');
  },

  async saveScenario(name: string, mode: 'demo' | 'observed', allocations: Allocation[]): Promise<{ id: string; result: Result }> {
    return request('/scenarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mode, allocations })
    });
  },

  async deleteScenario(id: string, adminToken?: string): Promise<{ status: string; id: string }> {
    return request(`/scenarios/${id}`, {
      method: 'DELETE',
      headers: adminToken ? { 'X-Admin-Token': adminToken } : undefined
    });
  },

  async getClusters(mode: 'demo' | 'observed' = 'demo'): Promise<{ method: string; wards: Record<string, number> }> {
    return request(`/clusters?mode=${mode}`);
  },

  async downloadPdfReport(mode: 'demo' | 'observed', allocations: Allocation[]): Promise<void> {
    const response = await fetch(`${API_BASE}/api/report.pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, allocations })
    });
    if (!response.ok) throw new Error('PDF report generation failed');
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nizhal-chennai-cooling-report-${mode}.pdf`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  },

  async importPopulation(file: File, source: string, adminToken?: string): Promise<{ imported: number; source: string }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('source', source);
    const response = await fetch(`${API_BASE}/api/import/population`, {
      method: 'POST',
      headers: adminToken ? { 'X-Admin-Token': adminToken } : undefined,
      body: formData
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || 'Failed to import population CSV');
    return result;
  },

  async importLandsat(file: File, adminToken?: string): Promise<{ wards_processed: number; metadata: Record<string, string> }> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${API_BASE}/api/import/landsat`, {
      method: 'POST',
      headers: adminToken ? { 'X-Admin-Token': adminToken } : undefined,
      body: formData
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || 'Failed to import Landsat bundle');
    return result;
  }
};

