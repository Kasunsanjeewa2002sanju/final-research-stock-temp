export interface HealthResponse {
  status: string;
  service: string;
  timestamp: string;
  events_loaded: number;
  indices_loaded: number;
}

export interface MarketSummary {
  aspi_index?: number;
  aspi_value?: number;
  aspi_change?: number;
  aspi_change_pct?: number;
  sp_sl20?: number;
  market_status?: string;
  turnover?: number;
  volume?: number;
  data_freshness?: string;
  last_updated?: string;
  [key: string]: unknown;
}

export interface DatasetStats {
  total_stock_records: number;
  unique_securities: number;
  historical_date_range: string;
  total_political_events: number;
  policy_events: number;
  election_events: number;
  arrest_events: number;
  event_impact_observations: number;
  selected_stocks_count: number;
}

export interface AspiTrendPoint {
  date: string;
  aspi: number;
  return_pct: number;
}

export interface SectorSummaryItem {
  sector: string;
  count: number;
  avg_composite_score: number;
  avg_policy: number;
  avg_arrest: number;
  avg_election: number;
}

export interface NewsArticle {
  id?: number | string;
  article_id?: string;
  headline: string;
  summary?: string;
  source_name?: string;
  published_date?: string;
  category?: string;
  sentiment_score?: number;
  sentiment_label?: string;
  url?: string;
  [key: string]: unknown;
}

export interface PredictionRecord {
  id?: number | string;
  prediction_id?: string;
  stock_symbol: string;
  headline?: string;
  category?: string;
  horizon?: number;
  predicted_return_pct?: number;
  predicted_direction?: string;
  confidence_pct?: number;
  created_at?: string;
  [key: string]: unknown;
}

export interface OverviewResponse {
  market: MarketSummary;
  dataset_stats: DatasetStats;
  aspi_trend: AspiTrendPoint[];
  sector_summary: SectorSummaryItem[];
  recent_news: NewsArticle[];
  recent_predictions: PredictionRecord[];
}

export interface StockItem {
  stock_symbol: string;
  company_name: string;
  sector: string;
  composite_sensitivity_score: number;
  policy_sensitivity: number;
  political_arrest_sensitivity: number;
  election_sensitivity: number;
  market_beta: number;
  sensitivity_rank: number;
  latest_price: number;
  change_pct: number;
  data_freshness: string;
  [key: string]: unknown;
}

export interface StocksResponse {
  stocks: StockItem[];
  total_count: number;
}

export interface PricePoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  turnover: number;
}

export interface StockEventOverlay {
  event_id: string;
  event_date: string;
  effective_trading_date: string;
  category: string;
  subcategory: string;
  title: string;
  description: string;
  price_t_minus_1: number | null;
  price_t0: number | null;
  stock_return_1d_pct: number | null;
  stock_return_5d_pct: number | null;
  car_0_1_pct: number | null;
  car_0_5_pct: number | null;
  source_name: string;
  source_url: string;
}

export interface StockHistoryResponse {
  symbol: string;
  company_name: string;
  sector: string;
  latest_price: number;
  change_pct: number;
  range_high: number;
  range_low: number;
  prices: PricePoint[];
  events: StockEventOverlay[];
}

export interface PoliticalEvent {
  event_id: string;
  event_date: string;
  event_category: string;
  event_subcategory?: string;
  event_title: string;
  event_description?: string;
  source_name?: string;
  source_url?: string;
  [key: string]: unknown;
}

export interface EventsResponse {
  events: PoliticalEvent[];
  count: number;
}

export interface NewsResponse {
  articles: NewsArticle[];
  count: number;
}

export interface PredictRequestPayload {
  article: Record<string, unknown>;
  stock_symbol: string;
  horizon: number;
}

export interface SimilarEventItem {
  event_id: string;
  title: string;
  event_date: string;
  category: string;
  similarity_score: number;
  actual_stock_return_pct: number;
  source_name: string;
  source_url: string;
}

export interface PredictResponse {
  stock_symbol: string;
  horizon: number;
  predicted_return_pct: number;
  predicted_direction: 'UP' | 'DOWN' | 'STABLE' | string;
  current_price: number;
  predicted_price: number;
  confidence_interval_95: [number, number];
  uncertainty_pct: number;
  direction_probabilities: Record<string, number>;
  direction_confidence_pct: number;
  shap_contributions: Record<string, number>;
  similar_historical_events: SimilarEventItem[];
  [key: string]: unknown;
}

export interface PredictionsLogResponse {
  predictions: PredictionRecord[];
  count: number;
}

export interface ModelPerformanceResponse {
  comparison: Record<string, unknown>[];
  ablation: Record<string, unknown>[];
  metrics: Record<string, unknown>;
}
