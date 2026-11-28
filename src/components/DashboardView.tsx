import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Droplets,
  Info,
  Leaf,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Table,
  Thermometer,
  Users,
  Wind,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  CommunitySummary,
  DailyRoutinePlan,
  EnvironmentalData,
  ImpactResult,
  NavSection,
} from '../types/airaware';
import { formatRelativeTimestamp, getAqiVisualTheme } from '../utils/aqiUi';
import { HeroSkylineIllustration } from './CityAirArt';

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

function MiniSparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 100;
      const y = 26 - ((v - min) / span) * 20;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox="0 0 100 30" className="mt-2 h-7 w-full overflow-visible" aria-hidden="true">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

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
  const [trendRange, setTrendRange] = useState<'24h' | '5d'>('24h');
  const [showChartTable, setShowChartTable] = useState(false);

  if (!env && loadingEnv) {
    return (
      <div className="space-y-5 animate-pulse" aria-label="Loading dashboard telemetry">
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

  const theme = getAqiVisualTheme(env.aqi, env.severity.level);
  const SeverityIcon =
    env.severity.level <= 2
      ? CheckCircle2
      : env.severity.level <= 4
      ? AlertTriangle
      : AlertOctagon;

  const chartData =
    trendRange === '24h'
      ? env.hourlyTrend.map((pt) => ({
          name: pt.label,
          aqi: pt.aqi,
          pm25: pt.pm25,
        }))
      : env.dailyTrend.map((d) => ({
          name: d.label,
          aqi: d.avgAqi,
          pm25: d.avgPm25,
        }));

  const pm25Series = env.hourlyTrend.slice(-10).map((h) => h.pm25);
  const pm10Series = env.hourlyTrend.slice(-10).map((h) => h.pm10);
  const tempSeries = env.hourlyTrend.slice(-10).map((h) => h.temperature);
  const humSeries = env.hourlyTrend.slice(-10).map((h) => h.humidity);

  return (
    <div className="space-y-5">
      {/* Honest Data Provenance Notice if Cached/Fallback */}
      {(env.source === 'fallback' || env.notice) && (
        <div
          role="status"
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
        {/* Main AQI Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 xl:col-span-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              {/* Circular Gauge */}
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
              aria-label="Refresh air quality readings"
              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <RefreshCw className={`h-4 w-4 ${loadingEnv ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* 6-Band AQI Scale Bar with Accessible Marker */}
          <div className="mt-4">
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 flex">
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
            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Last Updated: {formatRelativeTimestamp(env.fetchedAt)}</span>
              <span>{env.provider}</span>
            </div>
          </div>
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:col-span-7">
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  PM2.5
                </span>
                <Wind className="h-4 w-4 text-rose-500" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                {env.pollutants.pm25}
                <span className="ml-1 text-xs font-normal text-slate-500">µg/m³</span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Fine particles
              </p>
            </div>
            <MiniSparkline values={pm25Series} color="#E11D48" />
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  PM10
                </span>
                <Wind className="h-4 w-4 text-sky-500" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                {env.pollutants.pm10}
                <span className="ml-1 text-xs font-normal text-slate-500">µg/m³</span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Coarse dust & smoke
              </p>
            </div>
            <MiniSparkline values={pm10Series} color="#0284C7" />
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Temp.
                </span>
                <Thermometer className="h-4 w-4 text-violet-500" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                {env.weather.temperatureC}
                <span className="ml-0.5 text-sm font-normal text-slate-500">°C</span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Wind {env.weather.windKmh} km/h
              </p>
            </div>
            <MiniSparkline values={tempSeries} color="#7C3AED" />
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Humidity
                </span>
                <Droplets className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                {env.weather.humidityPct}
                <span className="ml-0.5 text-sm font-normal text-slate-500">%</span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {env.weather.conditionLabel}
              </p>
            </div>
            <MiniSparkline values={humSeries} color="#10B981" />
          </div>
        </div>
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
        {/* AQI Trend Chart */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              AQI Trend
            </h2>
            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setTrendRange('24h')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    trendRange === '24h'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  24 Hours
                </button>
                <button
                  type="button"
                  onClick={() => setTrendRange('5d')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    trendRange === '5d'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  5-Day
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowChartTable((v) => !v)}
                aria-label="Toggle accessible data table for AQI trend"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <Table className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {showChartTable ? (
            <div className="mt-4 max-h-48 overflow-y-auto clean-scroll">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="py-1.5 font-medium">Time</th>
                    <th className="py-1.5 text-right font-medium">US AQI</th>
                    <th className="py-1.5 text-right font-medium">PM2.5 (µg/m³)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {chartData.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-1.5 text-slate-700 dark:text-slate-300">{row.name}</td>
                      <td className="py-1.5 text-right font-mono-num font-semibold text-slate-900 dark:text-white">
                        {row.aqi}
                      </td>
                      <td className="py-1.5 text-right font-mono-num text-slate-600 dark:text-slate-400">
                        {row.pm25}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-4 h-48 w-full" role="img" aria-label={`AQI trend chart for ${env.location.name}`}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284C7" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="aqi"
                    name="US AQI"
                    stroke="#0284C7"
                    strokeWidth={2.5}
                    fill="url(#aqiGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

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
