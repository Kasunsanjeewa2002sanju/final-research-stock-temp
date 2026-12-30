import { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Sparkles,
  TrendingUp,
  TrendingDown,
  Sliders,
  History,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { api } from '@/api/client';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, CategoryBadge } from '@/components/ui/Badge';
import { EChart } from '@/components/charts/EChart';
import { formatNumber, formatPercent } from '@/utils/formatters';
import type { NewsArticle, PoliticalEvent, PredictResponse } from '@/api/types';
import type { EChartsOption } from 'echarts';

type InputMode = 'LIVE' | 'HISTORICAL' | 'SIMULATION';

const PRESETS = [
  {
    label: 'CBSL Rate Cut',
    headline:
      'Central Bank of Sri Lanka announces unexpected 100bps policy rate cut to stimulate private credit growth',
    category: 'GOVERNMENT_POLICY',
    sentiment: 0.45,
  },
  {
    label: 'Cabinet Reshuffle',
    headline:
      'High-profile ministerial arrest and cabinet reshuffle triggers parliamentary uncertainty',
    category: 'POLITICAL_ARREST',
    sentiment: -0.55,
  },
  {
    label: 'Presidential Poll',
    headline:
      'Election Commission officially gazettes presidential election polling schedule for September',
    category: 'ELECTION',
    sentiment: 0.1,
  },
];

export default function PredictPage() {
  const location = useLocation();
  const queryClient = useQueryClient();
  const prefilledArticle = (location.state as { article?: NewsArticle } | null)?.article;

  const [mode, setMode] = useState<InputMode>(prefilledArticle ? 'LIVE' : 'SIMULATION');
  const [selectedStock, setSelectedStock] = useState('COMB.N0000');
  const [horizon, setHorizon] = useState<number>(1);

  const [selectedNewsIdx, setSelectedNewsIdx] = useState(0);
  const [selectedEventIdx, setSelectedEventIdx] = useState(0);

  const [simHeadline, setSimHeadline] = useState(PRESETS[0].headline);
  const [simCategory, setSimCategory] = useState(PRESETS[0].category);
  const [simSentiment, setSimSentiment] = useState(PRESETS[0].sentiment);

  const [result, setResult] = useState<PredictResponse | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [predError, setPredError] = useState<string | null>(null);

  const stocksQuery = useQuery({ queryKey: ['stocks'], queryFn: api.getTopStocks });
  const newsQuery = useQuery({ queryKey: ['news', 'ALL'], queryFn: () => api.getNews('ALL', 30) });
  const eventsQuery = useQuery({ queryKey: ['events'], queryFn: () => api.getEvents('ALL') });
  const logQuery = useQuery({ queryKey: ['predictions-log'], queryFn: api.getPredictionsLog });

  const articles: NewsArticle[] = useMemo(() => {
    const list = newsQuery.data?.articles ?? [];
    if (prefilledArticle) {
      const preHeadline = prefilledArticle.headline || String(prefilledArticle.title || '');
      return [
        prefilledArticle,
        ...list.filter((a) => (a.headline || String(a.title || '')) !== preHeadline),
      ];
    }
    return list;
  }, [newsQuery.data?.articles, prefilledArticle]);

  const events: PoliticalEvent[] = eventsQuery.data?.events ?? [];

  useEffect(() => {
    if (prefilledArticle) {
      setMode('LIVE');
      setSelectedNewsIdx(0);
    }
  }, [prefilledArticle]);

  const handleRunPrediction = async () => {
    setIsPredicting(true);
    setPredError(null);

    let articlePayload: Record<string, unknown> | null = null;
    if (mode === 'LIVE') {
      const art = articles[selectedNewsIdx];
      if (art) articlePayload = { ...art };
    } else if (mode === 'HISTORICAL') {
      const ev = events[selectedEventIdx];
      if (ev) {
        articlePayload = {
          headline: ev.event_title,
          category: ev.event_category,
          source_name: ev.source_name || 'Official Gazette',
          published_date: ev.event_date,
          sentiment_score: 0.0,
        };
      }
    } else {
      articlePayload = {
        headline: simHeadline,
        category: simCategory,
        source_name: 'Policy Simulation Engine',
        published_date: new Date().toISOString().slice(0, 10),
        sentiment_score: simSentiment,
      };
    }

    if (!articlePayload) {
      setPredError('Please select a news article or enter a simulation headline.');
      setIsPredicting(false);
      return;
    }

    try {
      const res = await api.predict({
        article: articlePayload,
        stock_symbol: selectedStock,
        horizon,
      });
      setResult(res);
      await queryClient.invalidateQueries({ queryKey: ['predictions-log'] });
    } catch (err) {
      setPredError(err instanceof Error ? err.message : 'Prediction request failed.');
    } finally {
      setIsPredicting(false);
    }
  };

  const shapOption = useMemo<EChartsOption>(() => {
    const entries = Object.entries(result?.shap_contributions ?? {})
      .sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]))
      .slice(-8);
    return {
      grid: { left: 165, right: 24, top: 10, bottom: 26 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: { type: 'value', axisLabel: { formatter: (v: number) => `${v}%` } },
      yAxis: {
        type: 'category',
        data: entries.map(([k]) => k.replace(/_/g, ' ')),
        axisLabel: { width: 150, overflow: 'truncate' },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 18,
          data: entries.map(([, v]) => ({
            value: Number(v.toFixed(3)),
            itemStyle: {
              color: v >= 0 ? '#0f9d6b' : '#d93a3a',
              borderRadius: v >= 0 ? [0, 4, 4, 0] : [4, 0, 0, 4],
            },
          })),
        },
      ],
    };
  }, [result?.shap_contributions]);

  const probOption = useMemo<EChartsOption>(() => {
    const probs = result?.direction_probabilities ?? {};
    const up = Number(probs.UP ?? 50);
    const down = Number(probs.DOWN ?? 30);
    const stable = Number(probs.STABLE ?? 20);
    return {
      tooltip: { trigger: 'item', formatter: '{b}: {c}%' },
      series: [
        {
          type: 'pie',
          radius: ['52%', '76%'],
          label: { show: true, formatter: '{b}\n{c}%', fontSize: 11 },
          data: [
            { value: Math.round(up), name: 'UP', itemStyle: { color: '#0f9d6b' } },
            { value: Math.round(down), name: 'DOWN', itemStyle: { color: '#d93a3a' } },
            ...(stable > 0
              ? [{ value: Math.round(stable), name: 'STABLE', itemStyle: { color: '#53627a' } }]
              : []),
          ],
        },
      ],
    };
  }, [result?.direction_probabilities]);

  const fanOption = useMemo<EChartsOption>(() => {
    if (!result) return {};
    const p0 = result.current_price;
    const p1 = result.predicted_price;
    const [low, high] = result.confidence_interval_95;
    const mid = (p0 + p1) / 2;
    const midLow = (p0 + low) / 2;
    const midHigh = (p0 + high) / 2;
    const steps = ['T0 (Baseline)', `T+${Math.max(1, Math.floor(horizon / 2))}`, `T+${horizon}`];

    return {
      grid: { left: 54, right: 20, top: 20, bottom: 28 },
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: steps, boundaryGap: false },
      yAxis: { type: 'value', scale: true },
      series: [
        {
          name: '95% Upper Bound',
          type: 'line',
          data: [p0, Number(midHigh.toFixed(2)), high],
          lineStyle: { type: 'dashed', color: '#1b5cd6', width: 1.5 },
          symbol: 'none',
        },
        {
          name: 'Expected Price',
          type: 'line',
          data: [p0, Number(mid.toFixed(2)), p1],
          lineStyle: { color: '#00b8d9', width: 3 },
          itemStyle: { color: '#00b8d9' },
        },
        {
          name: '95% Lower Bound',
          type: 'line',
          data: [p0, Number(midLow.toFixed(2)), low],
          lineStyle: { type: 'dashed', color: '#1b5cd6', width: 1.5 },
          symbol: 'none',
        },
      ],
    };
  }, [result, horizon]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title="News-Driven Stock Reaction Predictor"
        description="Run XGBoost return forecasts with 95% conformal intervals, SHAP feature attributions, and historical analog matching."
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Predictor' }]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Input Controls */}
        <Card className="lg:col-span-5">
          <CardHeader
            title="Scenario & Model Parameters"
            description="Choose an input source, target equity, and forecast horizon"
          />
          <CardContent className="space-y-4">
            {/* Mode Tabs */}
            <div className="grid grid-cols-3 gap-1 rounded-button border border-border bg-surface-subtle p-1">
              {(
                [
                  { id: 'SIMULATION', label: 'Simulation' },
                  { id: 'LIVE', label: 'Live News' },
                  { id: 'HISTORICAL', label: 'Historical' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`rounded py-1.5 font-mono text-xs font-semibold transition-colors ${
                    mode === m.id
                      ? 'bg-blue-vibrant text-white shadow-soft'
                      : 'text-text-muted hover:text-text-primary'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Stock & Horizon */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-mono text-[11px] font-semibold uppercase text-text-muted">
                  Target Stock
                </label>
                <select
                  value={selectedStock}
                  onChange={(e) => setSelectedStock(e.target.value)}
                  className="w-full rounded-button border border-border bg-surface-subtle px-3 py-2 font-mono text-xs text-text-primary focus:border-blue-vibrant focus:outline-none"
                >
                  {(stocksQuery.data?.stocks ?? []).map((s) => (
                    <option key={s.stock_symbol} value={s.stock_symbol}>
                      {s.stock_symbol} ({s.sector})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[11px] font-semibold uppercase text-text-muted">
                  Horizon
                </label>
                <select
                  value={horizon}
                  onChange={(e) => setHorizon(Number(e.target.value))}
                  className="w-full rounded-button border border-border bg-surface-subtle px-3 py-2 font-mono text-xs text-text-primary focus:border-blue-vibrant focus:outline-none"
                >
                  <option value={1}>T+1 (Next Day)</option>
                  <option value={5}>T+5 (1 Week)</option>
                  <option value={21}>T+21 (1 Month)</option>
                </select>
              </div>
            </div>

            {mode === 'LIVE' && (
              <div>
                <label className="mb-1 block font-mono text-[11px] font-semibold uppercase text-text-muted">
                  Select Collected News Article ({articles.length})
                </label>
                <select
                  value={selectedNewsIdx}
                  onChange={(e) => setSelectedNewsIdx(Number(e.target.value))}
                  className="w-full rounded-button border border-border bg-surface-subtle px-3 py-2 text-xs text-text-primary focus:border-blue-vibrant focus:outline-none"
                >
                  {articles.map((a, idx) => (
                    <option key={idx} value={idx}>
                      [{a.category || 'NEWS'}] {String(a.headline || a.title || 'Untitled article').slice(0, 80)}
                    </option>
                  ))}
                </select>
                {articles[selectedNewsIdx] && (
                  <div className="mt-2 rounded-button border border-border bg-surface-subtle/60 p-3 text-xs text-text-muted">
                    <CategoryBadge category={articles[selectedNewsIdx].category} />
                    <p className="mt-1.5 font-medium text-text-primary">
                      {articles[selectedNewsIdx].headline || String(articles[selectedNewsIdx].title || 'Untitled article')}
                    </p>
                  </div>
                )}
              </div>
            )}

            {mode === 'HISTORICAL' && (
              <div>
                <label className="mb-1 block font-mono text-[11px] font-semibold uppercase text-text-muted">
                  Select Historical Shock ({events.length})
                </label>
                <select
                  value={selectedEventIdx}
                  onChange={(e) => setSelectedEventIdx(Number(e.target.value))}
                  className="w-full rounded-button border border-border bg-surface-subtle px-3 py-2 text-xs text-text-primary focus:border-blue-vibrant focus:outline-none"
                >
                  {events.map((ev, idx) => (
                    <option key={ev.event_id || idx} value={idx}>
                      {ev.event_date || ''} — {String(ev.event_title || ev.title || 'Political Event').slice(0, 70)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {mode === 'SIMULATION' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setSimHeadline(p.headline);
                        setSimCategory(p.category);
                        setSimSentiment(p.sentiment);
                      }}
                      className="rounded-chip border border-border bg-surface-subtle px-2.5 py-1 font-mono text-[10px] font-semibold text-text-muted hover:border-blue-vibrant hover:text-blue-vibrant"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] font-semibold uppercase text-text-muted">
                    News Headline
                  </label>
                  <textarea
                    rows={3}
                    value={simHeadline}
                    onChange={(e) => setSimHeadline(e.target.value)}
                    className="w-full rounded-button border border-border bg-surface-subtle p-2.5 text-xs text-text-primary focus:border-blue-vibrant focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-mono text-[11px] font-semibold uppercase text-text-muted">
                      Event Category
                    </label>
                    <select
                      value={simCategory}
                      onChange={(e) => setSimCategory(e.target.value)}
                      className="w-full rounded-button border border-border bg-surface-subtle px-2.5 py-2 font-mono text-xs text-text-primary"
                    >
                      <option value="GOVERNMENT_POLICY">Government Policy</option>
                      <option value="POLITICAL_ARREST">Political Arrest</option>
                      <option value="ELECTION">Election</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 flex items-center justify-between font-mono text-[11px] font-semibold uppercase text-text-muted">
                      <span className="flex items-center gap-1">
                        <Sliders className="h-3 w-3" /> Sentiment
                      </span>
                      <span>{simSentiment.toFixed(2)}</span>
                    </label>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={simSentiment}
                      onChange={(e) => setSimSentiment(Number(e.target.value))}
                      className="mt-2 w-full accent-blue-vibrant"
                    />
                  </div>
                </div>
              </div>
            )}

            {predError && (
              <div className="flex items-center gap-2 rounded-button border border-data-down/40 bg-data-down-subtle p-3 text-xs text-data-down">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{predError}</span>
              </div>
            )}

            <Button
              size="lg"
              className="w-full"
              onClick={handleRunPrediction}
              disabled={isPredicting}
              leftIcon={<Sparkles className="h-4 w-4" />}
            >
              {isPredicting ? 'Running XGBoost + SHAP...' : 'Run Prediction'}
            </Button>
          </CardContent>
        </Card>

        {/* Right: Prediction Output */}
        <div className="space-y-6 lg:col-span-7">
          {!result ? (
            <Card className="flex h-full min-h-[380px] flex-col items-center justify-center p-10 text-center">
              <Sparkles className="h-10 w-10 text-accent" />
              <h3 className="mt-3 font-heading text-lg font-bold text-text-primary">
                Ready to Forecast Stock Reaction
              </h3>
              <p className="mt-1 max-w-md text-xs text-text-muted">
                Select a live news headline, historical shock, or custom simulation on the left and
                click &ldquo;Run Prediction&rdquo; to compute expected return, 95% confidence
                intervals, and SHAP attributions.
              </p>
            </Card>
          ) : (
            <>
              {/* Summary Metrics */}
              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="p-4">
                  <div className="font-mono text-[10px] uppercase text-text-muted">
                    Expected T+{result.horizon} Return
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span
                      className={`font-mono text-2xl font-bold tabular-nums ${
                        result.predicted_return_pct >= 0 ? 'text-data-up' : 'text-data-down'
                      }`}
                    >
                      {formatPercent(result.predicted_return_pct, 2)}
                    </span>
                    <Badge variant={result.predicted_direction === 'UP' ? 'success' : 'danger'}>
                      {result.predicted_direction === 'UP' ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {result.predicted_direction}
                    </Badge>
                  </div>
                </Card>

                <Card className="p-4">
                  <div className="font-mono text-[10px] uppercase text-text-muted">
                    Target Price (LKR)
                  </div>
                  <div className="mt-2 font-mono text-2xl font-bold text-text-primary tabular-nums">
                    {formatNumber(result.predicted_price, 2)}
                  </div>
                  <div className="text-[11px] text-text-muted">
                    Baseline: LKR {formatNumber(result.current_price, 2)}
                  </div>
                </Card>

                <Card className="p-4">
                  <div className="font-mono text-[10px] uppercase text-text-muted">
                    95% Confidence Band
                  </div>
                  <div className="mt-2 font-mono text-sm font-bold text-blue-vibrant tabular-nums">
                    {formatNumber(result.confidence_interval_95[0], 2)} –{' '}
                    {formatNumber(result.confidence_interval_95[1], 2)}
                  </div>
                  <div className="text-[11px] text-text-muted">
                    Uncertainty: ±{result.uncertainty_pct}%
                  </div>
                </Card>
              </div>

              {/* Charts */}
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader title="Price Trajectory & 95% CI Fan" />
                  <CardContent>
                    <EChart option={fanOption} height={240} />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader title="Direction Probabilities" />
                  <CardContent>
                    <EChart option={probOption} height={240} />
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader
                  title="Local SHAP Feature Contributions"
                  description="Top drivers pushing this equity forecast positive or negative"
                />
                <CardContent>
                  <EChart option={shapOption} height={260} />
                </CardContent>
              </Card>

              {/* Similar Historical Events */}
              {result.similar_historical_events.length > 0 && (
                <Card>
                  <CardHeader title="Similar Historical Political Precedents" />
                  <CardContent className="grid gap-3 sm:grid-cols-2">
                    {result.similar_historical_events.map((ev) => (
                      <div
                        key={ev.event_id}
                        className="rounded-button border border-border bg-surface-subtle/60 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <CategoryBadge category={ev.category} />
                          <span className="font-mono text-[10px] font-bold text-blue-vibrant">
                            {ev.similarity_score}% match
                          </span>
                        </div>
                        <p className="mt-1.5 font-semibold text-text-primary">{ev.title}</p>
                        <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-text-muted">
                          <span>{ev.event_date}</span>
                          <span
                            className={
                              ev.actual_stock_return_pct >= 0 ? 'text-data-up' : 'text-data-down'
                            }
                          >
                            1D: {formatPercent(ev.actual_stock_return_pct, 2)}
                          </span>
                        </div>
                        {ev.source_url && (
                          <a
                            href={ev.source_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] text-blue-vibrant hover:underline"
                          >
                            {ev.source_name} <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>

      {/* Prediction Audit Tracker */}
      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <History className="h-4 w-4 text-blue-vibrant" />
              Prediction Audit Tracker ({logQuery.data?.count ?? 0})
            </span>
          }
          description="Chronological log of predictions persisted to SQLite"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-subtle font-mono text-[11px] uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Headline</th>
                <th className="px-4 py-3">Horizon</th>
                <th className="px-4 py-3">Direction</th>
                <th className="px-4 py-3 text-right">Predicted Return</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(logQuery.data?.predictions ?? []).slice(0, 15).map((p, i) => {
                const ret = Number(p.predicted_return_pct ?? 0);
                return (
                  <tr key={p.prediction_id || i} className="hover:bg-surface-subtle/50">
                    <td className="px-4 py-2.5 font-mono font-bold text-blue-vibrant">
                      {p.stock_symbol}
                    </td>
                    <td className="max-w-md truncate px-4 py-2.5 text-text-primary">
                      {p.headline || 'Simulation'}
                    </td>
                    <td className="px-4 py-2.5 font-mono">T+{p.horizon ?? 1}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={p.predicted_direction === 'UP' ? 'success' : 'danger'} size="sm">
                        {p.predicted_direction || (ret >= 0 ? 'UP' : 'DOWN')}
                      </Badge>
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono font-bold tabular-nums ${
                        ret >= 0 ? 'text-data-up' : 'text-data-down'
                      }`}
                    >
                      {formatPercent(ret, 2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
