import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Menu, Sun, Moon, RefreshCw, Activity } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { Badge } from '@/components/ui/Badge';
import { useThemePreference } from '@/stores/theme-store';
import { cn } from '@/lib/utils';

export interface HeaderProps {
  apiStatus: 'online' | 'offline' | 'checking';
  onRefreshNews?: () => void;
  isRefreshingNews?: boolean;
}

export const NAV_LINKS = [
  { to: '/', label: 'Overview' },
  { to: '/stocks', label: 'Stock Explorer' },
  { to: '/radar', label: 'Sensitivity Radar' },
  { to: '/events', label: 'Political Events' },
  { to: '/news', label: 'News Stream' },
  { to: '/predict', label: 'Predictor' },
  { to: '/models', label: 'Model Lab' },
  { to: '/downloads', label: 'Downloads' },
];

export function Header({ apiStatus, onRefreshNews, isRefreshingNews }: HeaderProps) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { isDark, toggleTheme } = useThemePreference();

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border bg-blue-navy text-white shadow-soft">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link
            to="/"
            className="group flex items-center gap-2.5 rounded-button focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <div className="transition-standard flex h-8 w-8 items-center justify-center rounded-button bg-accent font-heading text-xs font-black text-accent-foreground shadow-soft group-hover:scale-105">
              CSE
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-heading text-sm font-bold tracking-tight text-white">
                CSE NewsPredict
              </span>
              <span className="hidden text-[10px] text-blue-soft sm:block">
                Political Events &amp; Econometrics
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-1 font-sans text-xs font-medium lg:flex"
          >
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'transition-standard rounded-button px-2.5 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    isActive
                      ? 'bg-white/15 font-semibold text-white shadow-soft'
                      : 'text-blue-soft hover:bg-white/10 hover:text-white'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Toolbar */}
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1.5 border-r border-white/20 pr-2.5 font-mono text-[11px] sm:flex">
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  apiStatus === 'online'
                    ? 'animate-pulse bg-emerald-400'
                    : apiStatus === 'offline'
                      ? 'bg-rose-400'
                      : 'animate-ping bg-amber-400'
                )}
              />
              <span className="text-blue-soft">
                {apiStatus === 'online' ? 'API LIVE' : apiStatus === 'offline' ? 'OFFLINE' : 'SYNC'}
              </span>
            </div>

            {onRefreshNews && (
              <button
                type="button"
                onClick={onRefreshNews}
                disabled={isRefreshingNews}
                title="Scan Sri Lankan RSS News Feeds"
                className="transition-standard hidden items-center gap-1.5 rounded-button bg-accent px-2.5 py-1.5 font-sans text-xs font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-60 sm:inline-flex"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', isRefreshingNews && 'animate-spin')} />
                <span>{isRefreshingNews ? 'Scanning...' : 'Scan News'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="rounded-button p-1.5 text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-button p-1.5 text-white hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <Drawer
        isOpen={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        title="CSE NewsPredict"
        description="Colombo Stock Exchange Political Econometrics"
        side="left"
      >
        <div className="space-y-4">
          <nav className="space-y-1" aria-label="Mobile Navigation">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileDrawerOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'transition-standard flex items-center justify-between rounded-button px-3 py-2.5 text-sm font-medium',
                    isActive
                      ? 'bg-blue-ice font-semibold text-blue-navy dark:bg-blue-soft/20 dark:text-blue-vibrant'
                      : 'text-text-muted hover:bg-surface-subtle hover:text-text-primary'
                  )
                }
              >
                <span>{link.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="space-y-2 border-t border-border pt-4 font-mono text-xs text-text-muted">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-accent" />
                Backend Status
              </span>
              <Badge variant={apiStatus === 'online' ? 'success' : 'danger'} size="sm">
                {apiStatus.toUpperCase()}
              </Badge>
            </div>
            {onRefreshNews && (
              <button
                type="button"
                onClick={() => {
                  onRefreshNews();
                  setMobileDrawerOpen(false);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-button bg-accent px-3 py-2 font-sans text-xs font-semibold text-accent-foreground"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', isRefreshingNews && 'animate-spin')} />
                Scan Live News Feeds
              </button>
            )}
          </div>
        </div>
      </Drawer>
    </>
  );
}
