import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, ArrowRight } from 'lucide-react';
import { api } from '@/api/client';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EChart } from '@/components/charts/EChart';
import { formatNumber, formatPercent } from '@/utils/formatters';
import type { StockItem } from '@/api/types';
import type { EChartsOption } from 'echarts';

export default function SensitivityRadarPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedStock, setSelectedStock] = useState<StockItem | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['stocks'],
    queryFn: api.getTopStocks,
  });

  const stocks = data?.stocks ?? [];

  useEffect(() => {
    if (!selectedStock && stocks.length > 0) {
      setSelectedStock(stocks[0]);
    }
  }, [stocks, selectedStock]);

  const filteredStocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stocks.filter(
      (s) =>
        s.stock_symbol.toLowerCase().includes(q) ||
        s.company_name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q)
    );
  }, [stocks, search]);

  const radarOption = useMemo<EChartsOption>(() => {
    if (!selectedStock) return {};
    const vals = [
      Math.min(Number((selectedStock.policy_sensitivity || 0).toFixed(1)), 100),
      Math.min(Number((selectedStock.political_arrest_sensitivity || 0).toFixed(1)), 100),
      Math.min(Number((selectedStock.election_sensitivity || 0).toFixed(1)), 100),
      Math.min(Number(((selectedStock.market_beta || 1.05) * 60).toFixed(1)), 100),
      Math.min(Number(((selectedStock.composite_sensitivity_score || 0) * 0.2).toFixed(1)), 100),
    ];
    return {
      tooltip: {},
      radar: {
        indicator: [
          { name: 'Policy Sens.', max: 100 },
          { name: 'Arrest Sens.', max: 100 },
          { name: 'Election Sens.', max: 100 },
          { name: 'Beta (×60)', max: 100 },
          { name: 'Composite (×0.2)', max: 100 },
        ],
        radius: '66%',
      },
      series: [
        {
          type: 'radar',
          data: [
            {
              value: vals,
              name: selectedStock.stock_symbol,
              areaStyle: { color: 'rgba(0, 184, 217, 0.25)' },
              lineStyle: { color: '#00b8d9', width: 2.5 },
              itemStyle: { color: '#1b5cd6' },
            },
          ],
        },
      ],
    };
  }, [selectedStock]);

  const sectorPieOption = useMemo<EChartsOption>(() => {
    const counts: Record<string, number> = {};
    stocks.forEach((s) => {
      counts[s.sector] = (counts[s.sector] || 0) + 1;
    });
    return {
      tooltip: { trigger: 'item' },
      series: [
        {
          type: 'pie',
          radius: ['46%', '74%'],
          itemStyle: { borderRadius: 6, borderWidth: 2 },
          data: Object.entries(counts).map(([name, value]) => ({ name, value })),
        },
      ],
    };
  }, [stocks]);

  const top10BarOption = useMemo<EChartsOption>(() => {
    const top10 = [...stocks]
      .sort((a, b) => b.composite_sensitivity_score - a.composite_sensitivity_score)
      .slice(0, 10)
      .reverse();
    return {
      grid: { left: 105, right: 24, top: 12, bottom: 24 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: { type: 'value' },
      yAxis: { type: 'category', data: top10.map((s) => s.stock_symbol) },
      series: [
        {
          name: 'Composite Score',
          type: 'bar',
          data: top10.map((s) => Number(s.composite_sensitivity_score.toFixed(2))),
          barMaxWidth: 18,
          itemStyle: { color: '#1b5cd6', borderRadius: [0, 4, 4, 0] },
        },
      ],
    };
  }, [stocks]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title="Sensitivity Radar & Top 20 Equities"
        description="Multi-dimensional political sensitivity profiling across 248 screened CSE equities and the Top 20 selected universe."
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Sensitivity Radar' }]}
        actions={<Badge variant="accent">248 SCREENED • 20 SELECTED</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title="Multi-Axis Sensitivity Profile"
            description={
              selectedStock
                ? `${selectedStock.stock_symbol} — ${selectedStock.company_name}`
                : 'Select a stock'
            }
            action={
              <select
                value={selectedStock?.stock_symbol || ''}
                onChange={(e) => {
                  const found = stocks.find((s) => s.stock_symbol === e.target.value);
                  if (found) setSelectedStock(found);
                }}
                className="rounded-button border border-border bg-surface-subtle px-2.5 py-1.5 font-mono text-xs text-text-primary focus:border-blue-vibrant focus:outline-none"
              >
                {stocks.map((s) => (
                  <option key={s.stock_symbol} value={s.stock_symbol}>
                    {s.stock_symbol}
                  </option>
                ))}
              </select>
            }
          />
          <CardContent>
            <EChart option={radarOption} height={300} loading={isLoading} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader title="Sector Composition" description="Top 20 equity distribution" />
          <CardContent>
            <EChart option={sectorPieOption} height={300} loading={isLoading} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader title="Top 10 Composite Scores" description="Highest political shock responsiveness" />
          <CardContent>
            <EChart option={top10BarOption} height={300} loading={isLoading} />
          </CardContent>
        </Card>
      </div>

      {/* Full Leaderboard Table */}
      <Card>
        <CardHeader
          title="Top 20 Scientifically Selected Equities"
          description="Click any row to inspect its price chart & political event overlays in Stock Explorer"
          action={
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-subtle" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search symbol or sector..."
                className="w-full rounded-button border border-border bg-surface-subtle py-1.5 pl-8 pr-3 text-xs text-text-primary focus:border-blue-vibrant focus:outline-none"
              />
            </div>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-subtle font-mono text-[11px] uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Symbol</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Sector</th>
                <th className="px-4 py-3 text-right">Composite</th>
                <th className="px-4 py-3 text-right">Policy</th>
                <th className="px-4 py-3 text-right">Arrest</th>
                <th className="px-4 py-3 text-right">Election</th>
                <th className="px-4 py-3 text-right">Beta</th>
                <th className="px-4 py-3 text-right">Price (LKR)</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredStocks.map((s) => (
                <tr
                  key={s.stock_symbol}
                  onClick={() => setSelectedStock(s)}
                  className="cursor-pointer transition-colors hover:bg-surface-subtle/60"
                >
                  <td className="px-4 py-3 font-mono font-bold text-text-subtle">
                    #{s.sensitivity_rank}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-blue-vibrant">
                    {s.stock_symbol}
                  </td>
                  <td className="px-4 py-3 font-medium text-text-primary">{s.company_name}</td>
                  <td className="px-4 py-3 text-text-muted">{s.sector}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                    {formatNumber(s.composite_sensitivity_score, 2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {formatNumber(s.policy_sensitivity, 2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {formatNumber(s.political_arrest_sensitivity, 2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {formatNumber(s.election_sensitivity, 2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {formatNumber(s.market_beta, 2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    <div>{formatNumber(s.latest_price, 2)}</div>
                    <div
                      className={`text-[10px] ${
                        (s.change_pct ?? 0) >= 0 ? 'text-data-up' : 'text-data-down'
                      }`}
                    >
                      {formatPercent(s.change_pct, 2)}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/stocks?symbol=${encodeURIComponent(s.stock_symbol)}`);
                      }}
                      className="inline-flex items-center gap-1 rounded-button bg-blue-ice px-2.5 py-1 font-mono text-[11px] font-semibold text-blue-vibrant hover:bg-blue-soft/40"
                    >
                      Explore <ArrowRight className="h-3 w-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
