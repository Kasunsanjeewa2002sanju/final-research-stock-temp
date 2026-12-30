import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Calendar, ExternalLink } from 'lucide-react';
import { api } from '@/api/client';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge, CategoryBadge } from '@/components/ui/Badge';
import { Drawer } from '@/components/ui/Drawer';
import { EChart } from '@/components/charts/EChart';
import type { PoliticalEvent } from '@/api/types';
import type { EChartsOption } from 'echarts';

const CATEGORIES = [
  { id: 'ALL', label: 'All Categories' },
  { id: 'GOVERNMENT_POLICY', label: 'Government Policy' },
  { id: 'POLITICAL_ARREST', label: 'Political Arrest' },
  { id: 'ELECTION', label: 'Election' },
];

export default function EventsPage() {
  const [category, setCategory] = useState('ALL');
  const [year, setYear] = useState('ALL');
  const [search, setSearch] = useState('');
  const [drawerEvent, setDrawerEvent] = useState<PoliticalEvent | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => api.getEvents('ALL'),
  });

  const events = data?.events ?? [];

  const years = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => {
      if (e.event_date) set.add(e.event_date.slice(0, 4));
    });
    return Array.from(set).sort().reverse();
  }, [events]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (category !== 'ALL' && e.event_category !== category) return false;
      if (year !== 'ALL' && !e.event_date?.startsWith(year)) return false;
      if (q) {
        const hay = `${e.event_title} ${e.event_description || ''} ${e.source_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, category, year, search]);

  const timelineOption = useMemo<EChartsOption>(() => {
    const byCat: Record<string, [number, number, string][]> = {
      GOVERNMENT_POLICY: [],
      POLITICAL_ARREST: [],
      ELECTION: [],
    };
    events.forEach((e, idx) => {
      const yr = Number(e.event_date?.slice(0, 4) || 2010);
      const yIdx =
        e.event_category === 'GOVERNMENT_POLICY'
          ? 1
          : e.event_category === 'POLITICAL_ARREST'
            ? 2
            : 3;
      const jitter = ((idx % 7) - 3) * 0.06;
      const key = e.event_category in byCat ? e.event_category : 'GOVERNMENT_POLICY';
      byCat[key].push([yr, yIdx + jitter, e.event_title]);
    });

    return {
      grid: { left: 130, right: 24, top: 24, bottom: 32 },
      tooltip: {
        trigger: 'item',
        formatter: (p: unknown) => {
          const item = p as { value?: [number, number, string]; seriesName?: string };
          return `<div style="max-width:260px;white-space:normal;font-size:11px">
            <b>${item.seriesName} (${item.value?.[0]})</b><br/>
            ${item.value?.[2] || ''}
          </div>`;
        },
      },
      xAxis: { type: 'value', min: 1999, max: 2026, axisLabel: { formatter: '{value}' } },
      yAxis: {
        type: 'value',
        min: 0.5,
        max: 3.5,
        interval: 1,
        axisLabel: {
          formatter: (v: number) =>
            v === 1 ? 'Policy' : v === 2 ? 'Arrest' : v === 3 ? 'Election' : '',
        },
      },
      series: [
        {
          name: 'Government Policy',
          type: 'scatter',
          data: byCat.GOVERNMENT_POLICY,
          itemStyle: { color: '#e39b0b' },
          symbolSize: 9,
        },
        {
          name: 'Political Arrest',
          type: 'scatter',
          data: byCat.POLITICAL_ARREST,
          itemStyle: { color: '#d93a3a' },
          symbolSize: 9,
        },
        {
          name: 'Election',
          type: 'scatter',
          data: byCat.ELECTION,
          itemStyle: { color: '#1b5cd6' },
          symbolSize: 9,
        },
      ],
    };
  }, [events]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title="Sri Lankan Political Events Archive"
        description="Verified catalog of 141 political shocks (2000–2025) mapped to Colombo Stock Exchange trading days."
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Political Events' }]}
        actions={<Badge variant="navy">{filtered.length} MATCHING EVENTS</Badge>}
      />

      <Card>
        <CardHeader
          title="Chronological Shock Distribution (2000–2025)"
          description="Temporal clustering of Government Policy, Political Arrest, and Election events"
        />
        <CardContent>
          <EChart option={timelineOption} height={240} loading={isLoading} />
        </CardContent>
      </Card>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`rounded-button px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  category === c.id
                    ? 'bg-blue-vibrant text-white'
                    : 'bg-surface-subtle text-text-muted hover:text-text-primary'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="rounded-button border border-border bg-surface-subtle px-3 py-1.5 font-mono text-xs text-text-primary focus:border-blue-vibrant focus:outline-none"
          >
            <option value="ALL">All Years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-subtle" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event title, description, or source..."
              className="w-full rounded-button border border-border bg-surface-subtle py-1.5 pl-8 pr-3 text-xs text-text-primary focus:border-blue-vibrant focus:outline-none"
            />
          </div>
        </div>
      </Card>

      {/* Events Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-subtle font-mono text-[11px] uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Event Title</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((ev) => (
                <tr
                  key={ev.event_id}
                  onClick={() => setDrawerEvent(ev)}
                  className="cursor-pointer transition-colors hover:bg-surface-subtle/60"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-text-primary">
                    {ev.event_date}
                  </td>
                  <td className="px-4 py-3">
                    <CategoryBadge category={ev.event_category} />
                  </td>
                  <td className="px-4 py-3 font-medium text-text-primary">{ev.event_title}</td>
                  <td className="px-4 py-3 text-text-muted">{ev.source_name || 'Official Gazette'}</td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-mono text-[11px] font-semibold text-blue-vibrant hover:underline">
                      Inspect →
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Drawer
        isOpen={Boolean(drawerEvent)}
        onClose={() => setDrawerEvent(null)}
        title={drawerEvent?.event_title || 'Event Details'}
        description={drawerEvent?.event_id}
      >
        {drawerEvent && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <CategoryBadge category={drawerEvent.event_category} />
              <span className="flex items-center gap-1 font-mono text-xs text-text-muted">
                <Calendar className="h-3.5 w-3.5" /> {drawerEvent.event_date}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-text-primary">
              {drawerEvent.event_description || 'No additional description recorded.'}
            </p>
            <div className="rounded-button border border-border bg-surface-subtle p-3 text-xs">
              <div className="font-mono text-[10px] uppercase text-text-muted">Primary Source</div>
              <div className="mt-1 font-semibold text-text-primary">
                {drawerEvent.source_name || 'Official Gazette'}
              </div>
              {drawerEvent.source_url && (
                <a
                  href={drawerEvent.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-mono text-xs font-semibold text-blue-vibrant hover:underline"
                >
                  Open Source Citation <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
