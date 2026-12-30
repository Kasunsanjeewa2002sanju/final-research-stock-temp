import { Suspense, lazy } from 'react';
import { createBrowserRouter, RouterProvider, Navigate, useRouteError } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/api/query-client';
import { Shell } from '@/components/layout/Shell';

const OverviewPage = lazy(() => import('@/pages/OverviewPage'));
const StockExplorerPage = lazy(() => import('@/pages/StockExplorerPage'));
const SensitivityRadarPage = lazy(() => import('@/pages/SensitivityRadarPage'));
const EventsPage = lazy(() => import('@/pages/EventsPage'));
const NewsPage = lazy(() => import('@/pages/NewsPage'));
const PredictPage = lazy(() => import('@/pages/PredictPage'));
const ModelLabPage = lazy(() => import('@/pages/ModelLabPage'));
const DownloadsPage = lazy(() => import('@/pages/DownloadsPage'));

function RouteErrorFallback() {
  const err = useRouteError();
  const message = err instanceof Error ? err.message : 'An unexpected rendering error occurred.';
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <div className="rounded-card border border-border bg-surface-card p-8 shadow-card">
        <h2 className="font-heading text-xl font-bold text-data-down">Something went wrong</h2>
        <p className="mt-2 font-mono text-xs text-text-muted">{message}</p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-button bg-blue-vibrant px-4 py-2 text-xs font-semibold text-white hover:bg-blue-cobalt"
          >
            Reload Page
          </button>
          <a
            href="/"
            className="rounded-button border border-border bg-surface-subtle px-4 py-2 text-xs font-semibold text-text-primary"
          >
            Go to Overview
          </a>
        </div>
      </div>
    </div>
  );
}

function PageFallback() {
  return (
    <div className="flex min-h-[360px] items-center justify-center p-8">
      <div className="space-y-2 text-center">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        <div className="font-mono text-xs text-text-muted">Loading research module...</div>
      </div>
    </div>
  );
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <Shell />,
    errorElement: <RouteErrorFallback />,
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={<PageFallback />}>
            <OverviewPage />
          </Suspense>
        ),
      },
      {
        path: 'stocks',
        element: (
          <Suspense fallback={<PageFallback />}>
            <StockExplorerPage />
          </Suspense>
        ),
      },
      {
        path: 'radar',
        element: (
          <Suspense fallback={<PageFallback />}>
            <SensitivityRadarPage />
          </Suspense>
        ),
      },
      {
        path: 'events',
        element: (
          <Suspense fallback={<PageFallback />}>
            <EventsPage />
          </Suspense>
        ),
      },
      {
        path: 'news',
        element: (
          <Suspense fallback={<PageFallback />}>
            <NewsPage />
          </Suspense>
        ),
      },
      {
        path: 'predict',
        element: (
          <Suspense fallback={<PageFallback />}>
            <PredictPage />
          </Suspense>
        ),
      },
      {
        path: 'models',
        element: (
          <Suspense fallback={<PageFallback />}>
            <ModelLabPage />
          </Suspense>
        ),
      },
      {
        path: 'downloads',
        element: (
          <Suspense fallback={<PageFallback />}>
            <DownloadsPage />
          </Suspense>
        ),
      },
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
