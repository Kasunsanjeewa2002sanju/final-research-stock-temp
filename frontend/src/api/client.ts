import type {
  HealthResponse,
  OverviewResponse,
  StocksResponse,
  StockHistoryResponse,
  EventsResponse,
  NewsResponse,
  PredictRequestPayload,
  PredictResponse,
  PredictionsLogResponse,
  ModelPerformanceResponse,
} from './types';

const API_BASE = import.meta.env.VITE_API_BASE || '';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
    ...init,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  getHealth: () => requestJson<HealthResponse>('/api/health'),
  getOverview: () => requestJson<OverviewResponse>('/api/overview'),
  getTopStocks: () => requestJson<StocksResponse>('/api/stocks'),
  getStockHistory: (symbol: string, range: string = '1Y') =>
    requestJson<StockHistoryResponse>(
      `/api/stocks/${encodeURIComponent(symbol)}/history?range_limit=${encodeURIComponent(range)}`
    ),
  getEvents: (category: string = 'ALL', year?: number | string) => {
    const params = new URLSearchParams();
    if (category && category !== 'ALL') params.set('category', category);
    if (year && year !== 'ALL') params.set('year', String(year));
    const qs = params.toString();
    return requestJson<EventsResponse>(`/api/events${qs ? `?${qs}` : ''}`);
  },
  getNews: (category: string = 'ALL', limit = 50) =>
    requestJson<NewsResponse>(
      `/api/news?category=${encodeURIComponent(category)}&limit=${limit}`
    ),
  triggerNewsFetch: () =>
    requestJson<Record<string, unknown>>('/api/news/fetch', { method: 'POST' }),
  predict: (payload: PredictRequestPayload) =>
    requestJson<PredictResponse>('/api/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getPredictionsLog: () => requestJson<PredictionsLogResponse>('/api/predictions'),
  getModelPerformance: () => requestJson<ModelPerformanceResponse>('/api/models/performance'),
  getDownloadUrl: (filename: string) => `${API_BASE}/api/downloads/${filename}`,
};
