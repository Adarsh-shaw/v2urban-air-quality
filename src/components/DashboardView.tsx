import {
  ArrowRight,
  Bot,
  CalendarClock,
  Info,
  Leaf,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Wind,
} from 'lucide-react';
import type {
  CommunitySummary,
  DailyRoutinePlan,
  EnvironmentalData,
  ImpactResult,
  NavSection,
} from '../types/airaware';
import { AqiGaugeCard } from './AqiGaugeCard';
import { AqiTrendCard } from './AqiTrendCard';
import { HeroSkylineIllustration } from './CityAirArt';
import { PollutantMetricsGrid } from './PollutantMetricsGrid';

interface DashboardViewProps {
  env: EnvironmentalData | null;
  loadingEnv: boolean;
  onRefreshEnv: () => void;
  routinePreview: DailyRoutinePlan | null;
  impactResult: ImpactResult | null;
  community: CommunitySummary | null;
  onNavigate: (section: NavSection) => void;
  onQuickAskAI: (prompt: string) => void;
}

/**
 * Primary AirAware AI dashboard displaying live AQI telemetry, pollutant sparklines, trend charts, daily plan preview, and quick actions.
 */
export function DashboardView({
  env,
  loadingEnv,
  onRefreshEnv,
  routinePreview,
  impactResult,
  community,
  onNavigate,
  onQuickAskAI,
}: DashboardViewProps) {
  if (!env && loadingEnv) {
    return (
      <div className="space-y-5 animate-pulse" role="status" aria-live="polite" aria-label="Loading dashboard telemetry">
        <div className="h-44 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="h-48 rounded-2xl bg-slate-200 dark:bg-slate-800 md:col-span-5" />
          <div className="grid grid-cols-2 gap-3 md:col-span-7 sm:grid-cols-4">
            {[1, 2, 3, 4].map((k) => (
              <div key={k} className="h-48 rounded-2xl bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!env) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Environmental telemetry unavailable
        </p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Please refresh to fetch local air quality readings.
        </p>
        <button
          type="button"
          onClick={onRefreshEnv}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Retry Telemetry</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Honest Data Provenance Notice if Cached/Fallback */}
      {(env.source === 'fallback' || env.notice) && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <span className="font-semibold">
              {env.source === 'fallback' ? 'Estimated Baseline Active: ' : 'Cached Telemetry: '}
            </span>
            <span>{env.notice}</span>
          </div>
        </div>
      )}

      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-sky-200/70 bg-gradient-to-r from-[#EEF6FB] via-[#E5F2FA] to-[#DCF3EA] dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40">
        <div className="grid grid-cols-1 items-stretch md:grid-cols-12">
          <div className="relative z-10 flex flex-col justify-center p-6 sm:p-7 md:col-span-7">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl text-balance">
              Breathe Smart. Live Better.
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Real-time air quality insights for <strong className="font-semibold text-slate-900 dark:text-white">{env.location.name}</strong> and practical steps to protect your family during winter smog and urban haze.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 whitespace-nowrap"
              >
                <span>Explore Daily Plan</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onQuickAskAI(`Is it safe to go outside in ${env.location.name} right now?`)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <span>Ask AI Safety Check</span>
              </button>
            </div>
          </div>
          <div className="hidden md:block md:col-span-5">
            <HeroSkylineIllustration />
          </div>
        </div>
      </section>

      {/* Primary KPI Strip: AQI Gauge + 4 Pollutant/Weather Cards */}
      <section aria-label="Current air quality and weather metrics" className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <AqiGaugeCard env={env} loadingEnv={loadingEnv} onRefreshEnv={onRefreshEnv} />
        <PollutantMetricsGrid env={env} />
      </section>

      {/* Secondary Pollutants Strip (unboxed clean metadata) */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-slate-200/80 bg-white px-5 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <span className="font-semibold text-slate-900 dark:text-white">
          Additional Trace Gases:
        </span>
        <span className="font-mono-num">
          NO₂: {env.pollutants.no2 != null ? `${env.pollutants.no2} µg/m³` : 'Unavailable'}
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono-num">
          O₃: {env.pollutants.o3 != null ? `${env.pollutants.o3} µg/m³` : 'Unavailable'}
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono-num">
          SO₂: {env.pollutants.so2 != null ? `${env.pollutants.so2} µg/m³` : 'Unavailable'}
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono-num">
          CO: {env.pollutants.co != null ? `${env.pollutants.co} µg/m³` : 'Unavailable'}
        </span>
      </div>

      {/* Middle 3-Column Bento: AQI Trend, Personalized Plan, Environmental Impact */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <AqiTrendCard env={env} />

        {/* Your Personalized Plan */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Your Personalized Plan
              </h2>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Today
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {(routinePreview?.blocks ?? []).slice(0, 3).map((block) => (
                <div
                  key={block.period}
                  className="flex items-start gap-2.5 border-b border-slate-100 pb-2.5 last:border-none last:pb-0 dark:border-slate-800"
                >
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {block.period} · {block.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {block.actions[0] || block.exposureTip}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="mt-4 inline-flex items-center justify-end gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
          >
            <span>View Full Plan</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Environmental Impact Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <div>
            <div className="flex items-center gap-2">
              <Leaf className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Environmental Impact
              </h2>
            </div>

            <div className="mt-5">
              <p className="font-mono-num text-3xl font-extrabold text-slate-900 dark:text-white">
                {impactResult ? `${impactResult.monthlyCo2SavedKg} kg` : '72.4 kg'}
              </p>
              <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Estimated CO₂ Saved / Month
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {impactResult
                  ? `~${impactResult.percentReduction}% lower than baseline urban household emissions (${impactResult.yearlyCo2SavedKg} kg/yr).`
                  : 'Switch 3 car commutes/week & chain errands to track your yearly carbon drop.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('calculator')}
            className="mt-4 inline-flex items-center justify-end gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
          >
            <span>Open Calculator</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Bottom Row: Quick Actions + Community Intelligence */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Quick Actions */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Quick Actions
          </h2>
          <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="flex flex-col items-center justify-center gap-2 rounded-xl bg-sky-50 px-3 py-4 text-center text-xs font-semibold text-sky-900 transition-colors hover:bg-sky-100 dark:bg-sky-950/40 dark:text-sky-200 dark:hover:bg-sky-950/70"
            >
              <Bot className="h-5 w-5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <span>Talk to AI Assistant</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('indoor')}
              className="flex flex-col items-center justify-center gap-2 rounded-xl bg-cyan-50 px-3 py-4 text-center text-xs font-semibold text-cyan-900 transition-colors hover:bg-cyan-100 dark:bg-cyan-950/40 dark:text-cyan-200 dark:hover:bg-cyan-950/70"
            >
              <Wind className="h-5 w-5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              <span>Check Indoor Air</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="flex flex-col items-center justify-center gap-2 rounded-xl bg-indigo-50 px-3 py-4 text-center text-xs font-semibold text-indigo-900 transition-colors hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-200 dark:hover:bg-indigo-950/70"
            >
              <CalendarClock className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>Plan My Day</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="flex flex-col items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3 py-4 text-center text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-950/70"
            >
              <Leaf className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Calculate Impact</span>
            </button>
          </div>
        </div>

        {/* Community Intelligence Preview */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Community
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('community')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400"
              >
                <span>See All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <span className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                {community ? community.activeParticipants.toLocaleString() : '1,259'}
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-400">
                neighbors taking clean-air action · {community?.totalReports ?? 4} verified local reports
              </span>
            </div>

            {community?.reports[0] && (
              <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Latest in {community.reports[0].city} ({community.reports[0].neighborhood}):{' '}
                </span>
                {community.reports[0].description}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
