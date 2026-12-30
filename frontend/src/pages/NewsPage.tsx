import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, RefreshCw, Sparkles, ExternalLink, Newspaper } from 'lucide-react';
import { api } from '@/api/client';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, CategoryBadge } from '@/components/ui/Badge';
import type { NewsArticle } from '@/api/types';

export default function NewsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [scanning, setScanning] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['news', category],
    queryFn: () => api.getNews(category, 60),
  });

  const handleScan = async () => {
    setScanning(true);
    try {
      await api.triggerNewsFetch();
      await queryClient.invalidateQueries({ queryKey: ['news'] });
    } finally {
      setScanning(false);
    }
  };

  const articles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.articles ?? []).filter((a) => {
      if (!q) return true;
      return (
        String(a.headline || a.title || '').toLowerCase().includes(q) ||
        String(a.source_name || '').toLowerCase().includes(q) ||
        String(a.summary || '').toLowerCase().includes(q)
      );
    });
  }, [data?.articles, search]);

  const handlePredict = (article: NewsArticle) => {
    navigate('/predict', { state: { article } });
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title="Live News Intelligence Stream"
        description="Real-time Sri Lankan political, policy, and regulatory articles collected via public RSS feeds & indexed in SQLite."
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'News Stream' }]}
        actions={
          <Button
            variant="secondary"
            onClick={handleScan}
            disabled={scanning}
            leftIcon={<RefreshCw className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} />}
          >
            {scanning ? 'Scanning RSS Feeds...' : 'Scan Live RSS Feeds'}
          </Button>
        }
      />

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'GOVERNMENT_POLICY', 'POLITICAL_ARREST', 'ELECTION'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-button px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  category === cat
                    ? 'bg-blue-vibrant text-white'
                    : 'bg-surface-subtle text-text-muted hover:text-text-primary'
                }`}
              >
                {cat === 'ALL' ? 'All Feeds' : cat.replace(/_/g, ' ')}
              </button>
            ))}
          </div>

          <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-subtle" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search headlines or sources..."
              className="w-full rounded-button border border-border bg-surface-subtle py-1.5 pl-8 pr-3 text-xs text-text-primary focus:border-blue-vibrant focus:outline-none"
            />
          </div>
        </div>
      </Card>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-card bg-surface-card" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <Card className="p-10 text-center">
          <Newspaper className="mx-auto h-8 w-8 text-text-subtle" />
          <h3 className="mt-3 font-heading text-base font-bold text-text-primary">
            No Articles Found
          </h3>
          <p className="mt-1 text-xs text-text-muted">
            Click &ldquo;Scan Live RSS Feeds&rdquo; to collect fresh Sri Lankan political &amp; market news.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((art, idx) => {
            const sent = Number(art.sentiment_score ?? 0);
            return (
              <Card key={art.article_id || art.id || idx} className="flex flex-col justify-between">
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <CategoryBadge category={art.category} />
                    <span className="font-mono text-[11px] text-text-subtle">
                      {art.published_date?.slice(0, 10) || 'Recent'}
                    </span>
                  </div>

                  <h3 className="line-clamp-3 font-heading text-sm font-bold leading-snug text-text-primary">
                    {art.headline || String(art.title || 'Untitled article')}
                  </h3>

                  {art.summary && (
                    <p className="line-clamp-2 text-xs text-text-muted">{art.summary}</p>
                  )}
                </CardContent>

                <div className="flex items-center justify-between border-t border-border bg-surface-subtle/40 px-5 py-3">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-text-muted">
                    <span className="truncate max-w-[110px]">{art.source_name || 'Local RSS'}</span>
                    <Badge
                      variant={sent > 0.05 ? 'success' : sent < -0.05 ? 'danger' : 'default'}
                      size="sm"
                    >
                      {sent >= 0 ? `+${sent.toFixed(2)}` : sent.toFixed(2)}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2">
                    {art.url && (
                      <a
                        href={art.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Read original article"
                        className="rounded p-1 text-text-muted hover:bg-surface-subtle hover:text-text-primary"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handlePredict(art)}
                      leftIcon={<Sparkles className="h-3 w-3" />}
                    >
                      Predict
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
