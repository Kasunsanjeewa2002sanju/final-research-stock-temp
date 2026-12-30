import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, ExternalLink, TrendingUp, TrendingDown, Calendar } from 'lucide-react';
import { api } from '@/api/client';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge, CategoryBadge } from '@/components/ui/Badge';
import { EChart } from '@/components/charts/EChart';
import { formatNumber, formatPercent, formatCompactNumber } from '@/utils/formatters';
import type { StockEventOverlay } from '@/api/types';
import type { EChartsOption } from 'echarts';

const RANGES = ['1M', '6M', '1Y', '5Y', 'ALL'] as const;

const CAT_COLORS: Record<string, string> = {
  GOVERNMENT_POLICY: '#e39b0b',
  POLITICAL_ARREST: '#d93a3a',
  ELECTION: '#1b5cd6',
};

export default function StockExplorerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSymbol = searchParams.get('symbol') || 'COMB.N0000';
  const [selectedSymbol, setSelectedSymbol] = useState(initialSymbol);
  const [range, setRange] = useState<string>('1Y');
  const [search, setSearch] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<StockEventOverlay | null>(null);

  const stocksQuery = useQuery({
    queryKey: ['stocks'],
    queryFn: api.getTopStocks,
  });

  const historyQuery = useQuery({
    queryKey: ['stock-history', selectedSymbol, range],
    queryFn: () => api.getStockHistory(selectedSymbol, range),
    enabled: Boolean(selectedSymbol),
  });

  useEffect(() => {
    const evs = historyQuery.data?.events ?? [];
    setSelectedEvent(evs.length > 0 ? evs[0] : null);
  }, [historyQuery.data]);

  const handleSelectStock = (sym: string) => {
    setSelectedSymbol(sym);
    setSearchParams({ symbol: sym });
  };

  const filteredStocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (stocksQuery.data?.stocks ?? []).filter(
      (s) =>
        s.stock_symbol.toLowerCase().includes(q) ||
        s.company_name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q)
    );
  }, [stocksQuery.data?.stocks, search]);

  const priceStats = useMemo(() => {
    const prices = historyQuery.data?.prices ?? [];
    let upDays = 0;
    let downDays = 0;
    let maxGain = 0;
    let maxLoss = 0;
    for (let i = 1; i < prices.length; i++) {
      const prev = prices[i - 1].close;
      const curr = prices[i].close;
      if (prev > 0) {
        const ret = ((curr - prev) / prev) * 100;
        if (ret > 0) upDays++;
        else if (ret < 0) downDays++;
        if (ret > maxGain) maxGain = ret;
        if (ret < maxLoss) maxLoss = ret;
      }
    }
    return { upDays, downDays, maxGain, maxLoss };
  }, [historyQuery.data?.prices]);

  const chartOption = useMemo<EChartsOption>(() => {
    const prices = historyQuery.data?.prices ?? [];
    const events = historyQuery.data?.events ?? [];
    const dates = prices.map((p) => p.date);

    const markLines = events
      .map((ev) => {
        const targetDate = ev.effective_trading_date || ev.event_date;
        const matchDate = dates.find((d) => d >= targetDate);
        if (!matchDate) return null;
        return {
          xAxis: matchDate,
          name: ev.title,
          lineStyle: {
            color: CAT_COLORS[ev.category] || '#00b8d9',
            type: 'dashed' as const,
            width: 1.5,
          },
          label: { show: false },
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      grid: [
        { left: 56, right: 20, top: 20, height: '62%' },
        { left: 56, right: 20, top: '76%', height: '14%' },
      ],
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross' },
      },
      axisPointer: { link: [{ xAxisIndex: 'all' }] },
      xAxis: [
        { type: 'category', data: dates, boundaryGap: false, axisLabel: { show: false } },
        { type: 'category', data: dates, gridIndex: 1, boundaryGap: false },
      ],
      yAxis: [
        { type: 'value', scale: true },
        { type: 'value', gridIndex: 1, splitNumber: 2, axisLabel: { show: false } },
      ],
      series: [
        {
          name: 'Close (LKR)',
          type: 'line',
          data: prices.map((p) => p.close),
          smooth: true,
          showSymbol: false,
          lineStyle: { color: '#1b5cd6', width: 2 },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(27, 92, 214, 0.25)' },
                { offset: 1, color: 'rgba(27, 92, 214, 0.01)' },
              ],
            },
          },
          markLine: markLines.length > 0 ? { symbol: ['none', 'none'], data: markLines } : undefined,
        },
        {
          name: 'Volume',
          type: 'bar',
          xAxisIndex: 1,
          yAxisIndex: 1,
          data: prices.map((p) => p.volume),
          itemStyle: { color: 'rgba(0, 184, 217, 0.45)' },
        },
      ],
    };
  }, [historyQuery.data]);

  const activeStockMeta = stocksQuery.data?.stocks.find(
    (s) => s.stock_symbol === selectedSymbol
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title="Equity Price Explorer & Political Event Overlays"
        description="Inspect historical OHLCV trajectories for the Top 20 politically sensitive CSE equities with verified shock markers."
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Stock Explorer' }]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Sidebar: Top 20 Equities List */}
        <Card className="flex flex-col lg:col-span-4">
          <CardHeader
            title="Top 20 Sensitive Equities"
            description="Select a security to inspect price & event reactions"
          />
          <div className="border-b border-border p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-subtle" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by symbol, company, sector..."
                className="w-full rounded-button border border-border bg-surface-subtle py-2 pl-8 pr-3 text-xs text-text-primary placeholder:text-text-subtle focus:border-blue-vibrant focus:outline-none"
              />
            </div>
          </div>
          <div className="max-h-[600px] divide-y divide-border overflow-y-auto">
            {stocksQuery.isLoading ? (
              <div className="p-6 text-center text-xs text-text-muted">Loading Top 20 stocks...</div>
            ) : (
              filteredStocks.map((stk) => {
                const isSelected = stk.stock_symbol === selectedSymbol;
                const isUp = (stk.change_pct ?? 0) >= 0;
                return (
                  <button
                    key={stk.stock_symbol}
                    type="button"
                    onClick={() => handleSelectStock(stk.stock_symbol)}
                    className={`transition-standard flex w-full items-center justify-between gap-3 px-4 py-3 text-left ${
                      isSelected
                        ? 'bg-blue-ice/80 border-l-4 border-l-blue-vibrant dark:bg-blue-soft/15'
                        : 'hover:bg-surface-subtle/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-text-subtle">
                          #{stk.sensitivity_rank}
                        </span>
                        <span className="font-mono text-xs font-bold text-text-primary">
                          {stk.stock_symbol}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-text-muted">{stk.company_name}</p>
                      <span className="font-mono text-[10px] text-text-subtle">{stk.sector}</span>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-xs font-bold text-text-primary tabular-nums">
                        {formatNumber(stk.latest_price, 2)}
                      </div>
                      <div
                        className={`text-[11px] font-semibold tabular-nums ${
                          isUp ? 'text-data-up' : 'text-data-down'
                        }`}
                      >
                        {formatPercent(stk.change_pct, 2)}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* Right Panel: Chart + Stats + Overlaid Events */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader
              title={
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono">{selectedSymbol}</span>
                  <span className="text-sm font-normal text-text-muted">
                    {historyQuery.data?.company_name || activeStockMeta?.company_name}
                  </span>
                </div>
              }
              description={`${historyQuery.data?.sector || activeStockMeta?.sector || 'Equities'} • Market Beta: ${activeStockMeta?.market_beta ?? '—'}`}
              action={
                <div className="flex items-center gap-1 rounded-button border border-border bg-surface-subtle p-1">
                  {RANGES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRange(r)}
                      className={`rounded px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                        range === r
                          ? 'bg-blue-vibrant text-white'
                          : 'text-text-muted hover:text-text-primary'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              }
            />
            <CardContent>
              {/* Summary Strip */}
              <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-button border border-border bg-surface-subtle/60 p-3">
                  <div className="font-mono text-[10px] uppercase text-text-muted">Latest Close</div>
                  <div className="mt-1 font-mono text-base font-bold text-text-primary tabular-nums">
                    LKR {formatNumber(historyQuery.data?.latest_price, 2)}
                  </div>
                </div>
                <div className="rounded-button border border-border bg-surface-subtle/60 p-3">
                  <div className="font-mono text-[10px] uppercase text-text-muted">Period High / Low</div>
                  <div className="mt-1 font-mono text-xs font-semibold text-text-primary tabular-nums">
                    {formatNumber(historyQuery.data?.range_high, 2)} /{' '}
                    {formatNumber(historyQuery.data?.range_low, 2)}
                  </div>
                </div>
                <div className="rounded-button border border-border bg-surface-subtle/60 p-3">
                  <div className="font-mono text-[10px] uppercase text-text-muted">Up / Down Days</div>
                  <div className="mt-1 flex items-center gap-2 font-mono text-xs font-semibold">
                    <span className="flex items-center gap-0.5 text-data-up">
                      <TrendingUp className="h-3 w-3" /> {priceStats.upDays}
                    </span>
                    <span className="flex items-center gap-0.5 text-data-down">
                      <TrendingDown className="h-3 w-3" /> {priceStats.downDays}
                    </span>
                  </div>
                </div>
                <div className="rounded-button border border-border bg-surface-subtle/60 p-3">
                  <div className="font-mono text-[10px] uppercase text-text-muted">Max 1D Swing</div>
                  <div className="mt-1 font-mono text-xs font-semibold tabular-nums">
                    <span className="text-data-up">+{priceStats.maxGain.toFixed(1)}%</span> /{' '}
                    <span className="text-data-down">{priceStats.maxLoss.toFixed(1)}%</span>
                  </div>
                </div>
              </div>

              <EChart
                option={chartOption}
                height={380}
                loading={historyQuery.isLoading || historyQuery.isFetching}
              />

              {/* Legend for vertical event lines */}
              <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-border pt-3 font-mono text-[11px] text-text-muted">
                <span>Event Overlay Lines:</span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-data-warning" /> Government Policy
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-data-down" /> Political Arrest
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-vibrant" /> Election
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Overlaid Political Events in Range */}
          <Card>
            <CardHeader
              title={`Political Shocks in Window (${historyQuery.data?.events.length ?? 0})`}
              description="Click an event to inspect T0 price reaction and Cumulative Abnormal Return (CAR)"
            />
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {(historyQuery.data?.events ?? []).length === 0 ? (
                  <p className="text-xs text-text-muted">
                    No recorded political events in this timeframe. Try expanding range to 5Y or ALL.
                  </p>
                ) : (
                  historyQuery.data?.events.map((ev) => (
                    <button
                      key={ev.event_id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className={`w-full rounded-button border p-3 text-left transition-colors ${
                        selectedEvent?.event_id === ev.event_id
                          ? 'border-blue-vibrant bg-blue-ice/60 dark:bg-blue-soft/15'
                          : 'border-border bg-surface-subtle/40 hover:border-border-strong'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <CategoryBadge category={ev.category} />
                        <span className="font-mono text-[10px] text-text-subtle">
                          {ev.event_date}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs font-semibold text-text-primary">
                        {ev.title}
                      </p>
                    </button>
                  ))
                )}
              </div>

              {selectedEvent ? (
                <div className="rounded-card border border-border bg-surface-subtle/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <CategoryBadge category={selectedEvent.category} />
                    <span className="flex items-center gap-1 font-mono text-xs text-text-muted">
                      <Calendar className="h-3 w-3" /> {selectedEvent.event_date}
                    </span>
                  </div>
                  <h4 className="font-heading text-sm font-bold text-text-primary">
                    {selectedEvent.title}
                  </h4>
                  {selectedEvent.description && (
                    <p className="text-xs leading-relaxed text-text-muted">
                      {selectedEvent.description}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-xs">
                    <div className="rounded border border-border bg-surface-card p-2">
                      <div className="text-[10px] text-text-muted">1D Return</div>
                      <div
                        className={`font-bold ${
                          (selectedEvent.stock_return_1d_pct ?? 0) >= 0
                            ? 'text-data-up'
                            : 'text-data-down'
                        }`}
                      >
                        {formatPercent(selectedEvent.stock_return_1d_pct, 2)}
                      </div>
                    </div>
                    <div className="rounded border border-border bg-surface-card p-2">
                      <div className="text-[10px] text-text-muted">5D Return</div>
                      <div
                        className={`font-bold ${
                          (selectedEvent.stock_return_5d_pct ?? 0) >= 0
                            ? 'text-data-up'
                            : 'text-data-down'
                        }`}
                      >
                        {formatPercent(selectedEvent.stock_return_5d_pct, 2)}
                      </div>
                    </div>
                    <div className="rounded border border-border bg-surface-card p-2">
                      <div className="text-[10px] text-text-muted">CAR [0, 1]</div>
                      <div className="font-bold text-text-primary">
                        {formatPercent(selectedEvent.car_0_1_pct, 2)}
                      </div>
                    </div>
                    <div className="rounded border border-border bg-surface-card p-2">
                      <div className="text-[10px] text-text-muted">CAR [0, 5]</div>
                      <div className="font-bold text-text-primary">
                        {formatPercent(selectedEvent.car_0_5_pct, 2)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1 text-[11px] text-text-muted">
                    <span>Source: {selectedEvent.source_name}</span>
                    {selectedEvent.source_url && (
                      <a
                        href={selectedEvent.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-blue-vibrant hover:underline"
                      >
                        Citation <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center rounded-card border border-dashed border-border p-6 text-xs text-text-muted">
                  Select an event on the left to inspect abnormal return metrics.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
