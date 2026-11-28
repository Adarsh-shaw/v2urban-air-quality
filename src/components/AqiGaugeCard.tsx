import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import type { EnvironmentalData } from '../types/airaware';
import { formatRelativeTimestamp, getAqiVisualTheme } from '../utils/aqiUi';

interface AqiGaugeCardProps {
  env: EnvironmentalData;
  loadingEnv: boolean;
  onRefreshEnv: () => void;
}

/**
 * Displays the US EPA AQI circular gauge, accessible text severity label, 6-band scale bar, and refresh action.
 */
export function AqiGaugeCard({ env, loadingEnv, onRefreshEnv }: AqiGaugeCardProps) {
  const theme = getAqiVisualTheme(env.aqi, env.severity.level);
  const SeverityIcon =
    env.severity.level <= 2
      ? CheckCircle2
      : env.severity.level <= 4
      ? AlertTriangle
      : AlertOctagon;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 xl:col-span-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
            <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden="true">
              <circle
                cx="40"
                cy="40"
                r="33"
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                className="text-slate-100 dark:text-slate-800"
              />
              <circle
                cx="40"
                cy="40"
                r="33"
                fill="none"
                stroke={theme.gaugeStroke}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={207.3}
                strokeDashoffset={207.3 - (207.3 * theme.markerPercent) / 100}
              />
            </svg>
            <SeverityIcon
              className={`absolute h-7 w-7 ${theme.textClass}`}
              aria-hidden="true"
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Air Quality Index (US EPA)
            </p>
            <div className="mt-0.5 flex items-baseline gap-2.5">
              <span className="font-mono-num text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                {env.aqi}
              </span>
              <span className={`inline-flex items-center gap-1 text-sm font-bold ${theme.textClass}`}>
                <SeverityIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{env.severity.shortLabel}</span>
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {env.severity.category} · {env.severity.description}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefreshEnv}
          disabled={loadingEnv}
          aria-busy={loadingEnv}
          aria-label="Refresh air quality readings"
          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <RefreshCw className={`h-4 w-4 ${loadingEnv ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="mt-4">
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div className="h-full flex-1 bg-emerald-500" title="Good (0-50)" />
          <div className="h-full flex-1 bg-amber-400" title="Moderate (51-100)" />
          <div className="h-full flex-1 bg-orange-500" title="Poor / Sensitive (101-150)" />
          <div className="h-full flex-1 bg-rose-500" title="Unhealthy (151-200)" />
          <div className="h-full flex-1 bg-purple-600" title="Very Poor (201-300)" />
          <div className="h-full flex-1 bg-red-800" title="Severe (301+)" />
        </div>
        <div className="relative mt-1 h-2">
          <div
            className="absolute -top-0.5 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-slate-900 dark:bg-white"
            style={{ left: `${theme.markerPercent}%` }}
            aria-hidden="true"
          />
        </div>
        <div
          aria-live="polite"
          className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400"
        >
          <span>
            {loadingEnv
              ? 'Refreshing telemetry...'
              : `Last Updated: ${formatRelativeTimestamp(env.fetchedAt)}`}
          </span>
          <span>{env.provider}</span>
        </div>
      </div>
    </div>
  );
}
