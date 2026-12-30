import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Sparkles,
  Calendar,
  ArrowRight,
  Database,
  Award,
  Layers,
  Activity,
  ShieldAlert,
  TrendingUp,
  Newspaper,
  Radar,
  Cpu,
} from 'lucide-react';
import { api } from '@/api/client';
import { Button } from '@/components/ui/Button';
import { Badge, CategoryBadge } from '@/components/ui/Badge';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { EChart } from '@/components/charts/EChart';
import { formatNumber, formatPercent } from '@/utils/formatters';
import type { EChartsOption } from 'echarts';

export default function OverviewPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['overview'],
    queryFn: api.getOverview,
  });

  const aspiChartOption = useMemo<EChartsOption>(() => {
    const trend = data?.aspi_trend ?? [];
    return {
      grid: { left: 52, right: 20, top: 20, bottom: 28 },
      tooltip: {
        trigger: 'axis',
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [params];
          const p = arr[0] as { name?: string; value?: number; dataIndex?: number };
          const idx = p?.dataIndex ?? 0;
          const pt = trend[idx];
          if (!pt) return '';
          return `<div style="font-family:JetBrains Mono,monospace;font-size:11px">
            <div style="font-weight:700;margin-bottom:4px">${pt.date}</div>
            <div>ASPI: <b>${formatNumber(pt.aspi, 2)}</b></div>
            <div>Return: <b>${formatPercent(pt.return_pct, 2)}</b></div>
          </div>`;
        },
      },
      xAxis: {
        type: 'category',
        data: trend.map((t) => t.date),
        boundaryGap: false,
      },
      yAxis: {
        type: 'value',
        scale: true,
        axisLabel: {
          formatter: (v: number) => v.toLocaleString(),
        },
      },
      series: [
        {
          name: 'ASPI Index',
          type: 'line',
          data: trend.map((t) => t.aspi),
          smooth: true,
          showSymbol: false,
          lineStyle: { color: '#1b5cd6', width: 2.5 },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(27, 92, 214, 0.28)' },
                { offset: 1, color: 'rgba(27, 92, 214, 0.01)' },
              ],
            },
          },
        },
      ],
    };
  }, [data?.aspi_trend]);

  const sectorChartOption = useMemo<EChartsOption>(() => {
    const sectors = [...(data?.sector_summary ?? [])].sort(
      (a, b) => a.avg_composite_score - b.avg_composite_score
    );
    return {
      grid: { left: 130, right: 24, top: 14, bottom: 28 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: { type: 'value' },
      yAxis: {
        type: 'category',
        data: sectors.map((s) => s.sector),
        axisLabel: { width: 118, overflow: 'truncate' },
      },
      series: [
        {
          name: 'Avg Composite Score',
          type: 'bar',
          data: sectors.map((s) => s.avg_composite_score),
          barMaxWidth: 20,
          itemStyle: {
            color: '#00b8d9',
            borderRadius: [0, 4, 4, 0],
          },
        },
      ],
    };
  }, [data?.sector_summary]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-44 animate-pulse rounded-card bg-surface-card" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-card bg-surface-card" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-card bg-surface-card" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <Card className="p-8">
          <h2 className="font-heading text-xl font-bold text-data-down">
            Backend Connection Error
          </h2>
          <p className="mt-2 text-sm text-text-muted">
            {error instanceof Error ? error.message : 'Unable to reach FastAPI backend at /api/overview.'}
          </p>
          <p className="mt-1 font-mono text-xs text-text-subtle">
            Ensure `uvicorn api:app --host 127.0.0.1 --port 8000` is running.
          </p>
          <div className="mt-5">
            <Button onClick={() => refetch()}>Retry Connection</Button>
          </div>
        </Card>
      </div>
    );
  }

  const { market, dataset_stats, recent_news, recent_predictions } = data;
  const aspiVal = Number(market?.aspi_index ?? market?.aspi_value ?? data.aspi_trend.at(-1)?.aspi ?? 0);
  const aspiChg = Number(market?.aspi_change_pct ?? data.aspi_trend.at(-1)?.return_pct ?? 0);

  return (
    <div className="pb-14">
      {/* 1. Hero Section (NEW Dev Design System) */}
      <section className="via-blue-ice/40 relative overflow-hidden border-b border-border bg-gradient-to-br from-surface-white to-surface-card px-4 py-10 sm:px-6 lg:px-8">
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-20 bottom-0 h-48 w-48 rounded-full bg-blue-vibrant/5 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="navy" size="sm">
                  Academic Research
                </Badge>
                <Badge variant="outline" size="sm">
                  SLIIT 2026
                </Badge>
                <span className="flex items-center gap-1 font-mono text-[11px] text-text-muted">
                  <ShieldAlert className="h-3 w-3 text-data-warning" aria-hidden="true" />
                  <span>Zero-leakage walk-forward validation • Market Model [-120, -21]</span>
                </span>
              </div>

              <h1 className="font-heading text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl lg:text-5xl">
                Colombo Stock Exchange &amp; Political News Prediction
              </h1>

              <p className="text-base text-text-muted sm:text-lg">
                Empirical quantitative platform analyzing Sri Lankan political shocks, policy
                announcements, and elections against Top 20 CSE equities using XGBoost &amp; SHAP
                ({dataset_stats.historical_date_range}).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate('/predict')}
                leftIcon={<Sparkles className="h-4 w-4" />}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Analyse news impact
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/events')}
                leftIcon={<Calendar className="h-4 w-4" />}
              >
                Explore 141 events
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Market Overview Strip */}
      <div className="border-b border-border bg-surface-subtle/80 px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 font-mono text-xs text-text-muted">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              <span className="font-semibold text-text-primary">Colombo Stock Exchange</span>
            </div>
            <div className="hidden items-center gap-1.5 sm:flex">
              <Database className="h-3.5 w-3.5 text-blue-vibrant" />
              <span>
                {dataset_stats.total_stock_records.toLocaleString()} Records (
                {dataset_stats.unique_securities} Securities)
              </span>
            </div>
            <div className="hidden items-center gap-1.5 md:flex">
              <Layers className="h-3.5 w-3.5 text-blue-vibrant" />
              <span>{dataset_stats.event_impact_observations.toLocaleString()} Event Observations</span>
            </div>
          </div>
          <Badge variant="accent" size="sm">
            {String(market?.market_status || market?.data_freshness || 'RESEARCH PANEL READY')}
          </Badge>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        {/* 3. KPI StatCards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="ASPI Benchmark"
            value={aspiVal > 0 ? formatNumber(aspiVal, 2) : '—'}
            delta={
              aspiChg !== 0
                ? { value: formatPercent(aspiChg, 2), isPositive: aspiChg >= 0 }
                : undefined
            }
            subtitle="All Share Price Index latest close"
            icon={<Activity className="h-4 w-4" />}
            accentColor="blue"
          />
          <StatCard
            label="Historical Stock Records"
            value={dataset_stats.total_stock_records.toLocaleString()}
            subtitle={`${dataset_stats.unique_securities} securities • 2001–2025 daily series`}
            icon={<Database className="h-4 w-4" />}
            accentColor="cyan"
          />
          <StatCard
            label="Verified Political Events"
            value={dataset_stats.total_political_events}
            subtitle={`${dataset_stats.policy_events} Policy • ${dataset_stats.arrest_events} Arrests • ${dataset_stats.election_events} Elections`}
            icon={<Award className="h-4 w-4" />}
            accentColor="warning"
          />
          <StatCard
            label="Selected Target Universe"
            value={`Top ${dataset_stats.selected_stocks_count}`}
            subtitle={`${dataset_stats.event_impact_observations.toLocaleString()} event-stock pairs modeled`}
            icon={<TrendingUp className="h-4 w-4" />}
            accentColor="up"
          />
        </div>

        {/* 4. ASPI Trend & Sector Sensitivity Charts */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader
              title="ASPI Index Trajectory (Recent 120 Trading Days)"
              description="Colombo Stock Exchange All Share Price Index daily closing series"
              action={<Badge variant="outline">DAILY SERIES</Badge>}
            />
            <CardContent>
              <EChart option={aspiChartOption} height={300} />
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader
              title="Sector Political Sensitivity"
              description="Mean composite sensitivity score across Top 20 equities"
              action={<Badge variant="accent">BY SECTOR</Badge>}
            />
            <CardContent>
              <EChart option={sectorChartOption} height={300} />
            </CardContent>
          </Card>
        </div>

        {/* 5. Four-Step Econometric Workflow */}
        <Card>
          <CardHeader
            title="How the Prediction Pipeline Works"
            description="End-to-end zero-lookahead architecture from live news ingestion to explainable stock return forecasts"
          />
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: '01',
                  title: 'News & Event Ingestion',
                  desc: 'Public Sri Lankan RSS feeds & 141 verified political shocks mapped to CSE trading sessions.',
                },
                {
                  step: '02',
                  title: 'Two-Stage NLP & Sentiment',
                  desc: 'Classifies Government Policy, Political Arrest, and Election polarity scores.',
                },
                {
                  step: '03',
                  title: 'Market Model [-120, -21]',
                  desc: 'Computes abnormal returns (AR/CAR) and rolling stock beta without lookahead leakage.',
                },
                {
                  step: '04',
                  title: 'XGBoost + SHAP Forecast',
                  desc: 'Generates T+1/T+5/T+21 return %, 95% CI bounds, and local SHAP feature attributions.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-card border border-border bg-surface-subtle/60 p-4"
                >
                  <span className="font-mono text-xs font-bold text-accent">STEP {item.step}</span>
                  <h4 className="mt-1 font-heading text-sm font-bold text-text-primary">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-text-muted">{item.desc}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 6. Quick Module Shortcuts */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              to: '/stocks',
              title: 'Stock Explorer',
              desc: 'OHLCV price charts overlaid with political shock markers.',
              icon: TrendingUp,
            },
            {
              to: '/radar',
              title: 'Sensitivity Radar',
              desc: 'Compare Top 20 equities across policy, arrest & election axes.',
              icon: Radar,
            },
            {
              to: '/news',
              title: 'Live News Stream',
              desc: 'Scan Sri Lankan RSS feeds and trigger instant predictions.',
              icon: Newspaper,
            },
            {
              to: '/models',
              title: 'Model Lab',
              desc: 'Walk-forward MAE benchmarks and feature ablation study.',
              icon: Cpu,
            },
          ].map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.to}
                to={mod.to}
                className="transition-standard group rounded-card border border-border bg-surface-card p-5 shadow-soft hover:border-blue-vibrant hover:shadow-card"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-button bg-blue-ice text-blue-vibrant">
                    <Icon className="h-4 w-4" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-text-subtle transition-transform group-hover:translate-x-1 group-hover:text-blue-vibrant" />
                </div>
                <h3 className="mt-3 font-heading text-sm font-bold text-text-primary">
                  {mod.title}
                </h3>
                <p className="mt-1 text-xs text-text-muted">{mod.desc}</p>
              </Link>
            );
          })}
        </div>

        {/* 7. Recent News & Recent Predictions */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Latest Collected News"
              description="Recent Sri Lankan political & market headlines"
              action={
                <Link to="/news" className="font-mono text-xs font-semibold text-blue-vibrant hover:underline">
                  View all →
                </Link>
              }
            />
            <CardContent className="divide-y divide-border p-0">
              {recent_news.length === 0 ? (
                <div className="p-6 text-center text-xs text-text-muted">
                  No recent articles cached. Click &ldquo;Scan News&rdquo; in the top bar to fetch.
                </div>
              ) : (
                recent_news.map((art, i) => (
                  <div key={art.article_id || i} className="px-5 py-3.5 hover:bg-surface-subtle/50">
                    <div className="flex items-center justify-between gap-2">
                      <CategoryBadge category={art.category} />
                      <span className="font-mono text-[11px] text-text-subtle">
                        {art.published_date?.slice(0, 10) || 'Recent'}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-sm font-medium text-text-primary">
                      {art.headline || String(art.title || 'Untitled article')}
                    </p>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-text-muted">
                      <span>{art.source_name || 'Local Feed'}</span>
                      <Link
                        to="/predict"
                        className="font-mono font-semibold text-blue-vibrant hover:underline"
                      >
                        Predict →
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              title="Recent Prediction Audit Log"
              description="Latest model inference runs logged to SQLite"
              action={
                <Link to="/predict" className="font-mono text-xs font-semibold text-blue-vibrant hover:underline">
                  Open Predictor →
                </Link>
              }
            />
            <CardContent className="divide-y divide-border p-0">
              {recent_predictions.length === 0 ? (
                <div className="p-6 text-center text-xs text-text-muted">
                  No predictions logged yet. Run a scenario in the Predictor tab.
                </div>
              ) : (
                recent_predictions.map((pred, i) => {
                  const ret = Number(pred.predicted_return_pct ?? 0);
                  const isUp = (pred.predicted_direction || (ret >= 0 ? 'UP' : 'DOWN')) === 'UP';
                  return (
                    <div
                      key={pred.prediction_id || i}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-surface-subtle/50"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-text-primary">
                            {pred.stock_symbol}
                          </span>
                          <Badge variant={isUp ? 'success' : 'danger'} size="sm">
                            {pred.predicted_direction || (isUp ? 'UP' : 'DOWN')}
                          </Badge>
                        </div>
                        <p className="mt-1 truncate text-xs text-text-muted">
                          {pred.headline || 'Custom policy scenario'}
                        </p>
                      </div>
                      <span
                        className={`font-mono text-sm font-bold tabular-nums ${
                          ret >= 0 ? 'text-data-up' : 'text-data-down'
                        }`}
                      >
                        {formatPercent(ret, 2)}
                      </span>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
