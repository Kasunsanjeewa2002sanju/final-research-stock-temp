import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';
import { api } from '@/api/client';

export function Shell() {
  const queryClient = useQueryClient();
  const [isRefreshingNews, setIsRefreshingNews] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: api.getHealth,
    refetchInterval: 30_000,
  });

  const apiStatus: 'online' | 'offline' | 'checking' = healthQuery.isLoading
    ? 'checking'
    : healthQuery.isError
      ? 'offline'
      : 'online';

  const handleRefreshNews = async () => {
    setIsRefreshingNews(true);
    try {
      const res = await api.triggerNewsFetch();
      await queryClient.invalidateQueries({ queryKey: ['news'] });
      await queryClient.invalidateQueries({ queryKey: ['overview'] });
      const count = (res.new_articles as number | undefined) ?? (res.total_fetched as number | undefined);
      setToast({
        type: 'success',
        message:
          count !== undefined
            ? `Live RSS scan completed — ${count} articles processed.`
            : 'Live Sri Lankan RSS news collection completed.',
      });
    } catch (err) {
      setToast({
        type: 'error',
        message: err instanceof Error ? err.message : 'News scan failed.',
      });
    } finally {
      setIsRefreshingNews(false);
    }
  };

  return (
    <div className="selection:bg-accent/20 flex min-h-screen flex-col bg-background text-text-primary transition-colors">
      <a
        href="#main-content"
        className="sr-only text-xs font-medium focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-button focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-foreground focus:shadow-elevated"
      >
        Skip to main content
      </a>

      <Header
        apiStatus={apiStatus}
        onRefreshNews={handleRefreshNews}
        isRefreshingNews={isRefreshingNews}
      />

      {toast && (
        <div className="border-b border-border bg-surface-card px-4 py-2.5 shadow-soft sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-data-up" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-data-down" />
              )}
              <span className="font-medium text-text-primary">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded p-1 text-text-muted hover:bg-surface-subtle"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <main id="main-content" className="flex flex-1 flex-col focus:outline-none" tabIndex={-1}>
        <Outlet />
      </main>

      <Footer apiStatus={apiStatus} />
    </div>
  );
}
