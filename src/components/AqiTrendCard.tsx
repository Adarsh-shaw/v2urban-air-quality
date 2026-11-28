import { useState } from 'react';
import { Table } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { EnvironmentalData } from '../types/airaware';

interface AqiTrendCardProps {
  env: EnvironmentalData;
}

/**
 * Interactive 24-hour and 5-day AQI trend chart with a WCAG-compliant tabular data view toggle.
 */
export function AqiTrendCard({ env }: AqiTrendCardProps) {
  const [trendRange, setTrendRange] = useState<'24h' | '5d'>('24h');
  const [showChartTable, setShowChartTable] = useState(false);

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

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          AQI Trend
        </h2>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800" role="group" aria-label="Chart time range">
            <button
              type="button"
              aria-pressed={trendRange === '24h'}
              onClick={() => setTrendRange('24h')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                trendRange === '24h'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              24 Hours
            </button>
            <button
              type="button"
              aria-pressed={trendRange === '5d'}
              onClick={() => setTrendRange('5d')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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
            aria-pressed={showChartTable}
            onClick={() => setShowChartTable((v) => !v)}
            aria-label="Toggle accessible data table for AQI trend"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <Table className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <span className="sr-only" aria-live="polite">
        Showing {trendRange === '24h' ? '24-hour' : '5-day'} AQI {showChartTable ? 'data table' : 'trend chart'} for {env.location.name}.
      </span>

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
  );
}
