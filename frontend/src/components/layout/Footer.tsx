import { Server } from 'lucide-react';

export function Footer({ apiStatus }: { apiStatus: 'online' | 'offline' | 'checking' }) {
  const statusLabel =
    apiStatus === 'online' ? 'API Online' : apiStatus === 'offline' ? 'API Offline' : 'Connecting';

  return (
    <footer
      className="mt-auto border-t border-border bg-surface-card/90 px-4 py-4 text-xs text-text-muted backdrop-blur-sm lg:px-8"
      role="contentinfo"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 md:flex-row">
        <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-1.5 font-heading font-semibold text-text-primary">
            <span className="inline-block h-2 w-2 rounded-full bg-accent" />
            CSE NewsPredict
          </div>
          <span className="hidden text-border sm:inline">|</span>
          <span className="text-[11px] text-text-muted">
            Colombo Stock Exchange Political News-Driven Prediction Platform (2000–2025)
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-[11px] md:justify-end">
          <span className="hidden sm:inline">XGBoost + SHAP</span>
          <span className="hidden text-border sm:inline">•</span>
          <span className="hidden sm:inline">Market Model [-120, -21]</span>
          <div className="flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-2.5 py-1">
            <Server className="h-3 w-3 text-text-muted" aria-hidden="true" />
            <span>API:</span>
            <span className="inline-flex items-center gap-1">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiStatus === 'online'
                    ? 'animate-pulse bg-data-up'
                    : apiStatus === 'offline'
                      ? 'bg-data-down'
                      : 'animate-ping bg-data-warning'
                }`}
              />
              <span className="font-medium text-text-primary">{statusLabel}</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
