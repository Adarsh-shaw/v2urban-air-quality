import { Droplets, Thermometer, Wind } from 'lucide-react';
import type { EnvironmentalData } from '../types/airaware';

interface PollutantMetricsGridProps {
  env: EnvironmentalData;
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

/**
 * Renders the 4 primary environmental KPI cards (PM2.5, PM10, Temperature, Humidity) with 10-point sparklines.
 */
export function PollutantMetricsGrid({ env }: PollutantMetricsGridProps) {
  const pm25Series = env.hourlyTrend.slice(-10).map((h) => h.pm25);
  const pm10Series = env.hourlyTrend.slice(-10).map((h) => h.pm10);
  const tempSeries = env.hourlyTrend.slice(-10).map((h) => h.temperature);
  const humSeries = env.hourlyTrend.slice(-10).map((h) => h.humidity);

  return (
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
  );
}
