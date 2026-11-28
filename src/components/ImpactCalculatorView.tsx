import { useEffect, useState } from 'react';
import { BarChart3, Info, Leaf, RotateCcw, ShieldAlert } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { calculateImpactApi } from '../services/api';
import type { ImpactInputs, ImpactResult } from '../types/airaware';

interface ImpactCalculatorViewProps {
  inputs: ImpactInputs;
  result: ImpactResult | null;
  onChangeInputs: (next: ImpactInputs) => void;
  onResultUpdated: (res: ImpactResult) => void;
}

const DEFAULT_INPUTS: ImpactInputs = {
  commuteKmPerDay: 14,
  carDaysSwitchedToTransit: 3,
  shortTripsEliminatedPerWeek: 3,
  efficientApplianceHoursPerDay: 4,
  thermostatAdjustmentDegC: 1.5,
  renewableOrLowCarbonMealsPerWeek: 4,
};

export function ImpactCalculatorView({
  inputs,
  result,
  onChangeInputs,
  onResultUpdated,
}: ImpactCalculatorViewProps) {
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setCalculating(true);
    const timer = setTimeout(async () => {
      try {
        const res = await calculateImpactApi(inputs);
        if (!cancelled) onResultUpdated(res);
      } catch {
        // Keep previous valid result if transient error
      } finally {
        if (!cancelled) setCalculating(false);
      }
    }, 140);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [inputs, onResultUpdated]);

  const updateField = <K extends keyof ImpactInputs>(key: K, value: ImpactInputs[K]) => {
    onChangeInputs({ ...inputs, [key]: value });
  };

  const comparisonData = result
    ? [
        { name: 'Previous Baseline', kgCo2: result.baselineYearlyCo2Kg },
        { name: 'With Clean-Air Habits', kgCo2: result.newYearlyCo2Kg },
      ]
    : [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Leaf className="h-4 w-4" aria-hidden="true" />
              <span>Environmental Impact Calculator</span>
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              Measure Your Household Carbon Reduction
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Adjust daily commute and energy habits to compare monthly and yearly CO₂ savings against a typical urban household baseline.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeInputs(DEFAULT_INPUTS)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>
        </div>

        {/* Critical Scientific Distinction Banner */}
        {result && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/80 p-3.5 text-xs leading-relaxed text-sky-950 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-100">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <span>{result.exposureVsEmissionsClarification}</span>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Interactive Controls */}
        <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Daily Lifestyle Inputs
          </h2>

          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Round-Trip Commute Distance:{' '}
            <strong className="font-mono-num text-slate-900 dark:text-white">
              {inputs.commuteKmPerDay} km/day
            </strong>
            <input
              type="range"
              min={0}
              max={80}
              step={1}
              value={inputs.commuteKmPerDay}
              aria-valuetext={`${inputs.commuteKmPerDay} kilometers per day`}
              onChange={(e) => updateField('commuteKmPerDay', Number(e.target.value))}
              className="mt-2 w-full accent-emerald-600"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Car Commute Days Switched to Public Transit:{' '}
            <strong className="font-mono-num text-slate-900 dark:text-white">
              {inputs.carDaysSwitchedToTransit} days/wk
            </strong>
            <input
              type="range"
              min={0}
              max={7}
              step={1}
              value={inputs.carDaysSwitchedToTransit}
              aria-valuetext={`${inputs.carDaysSwitchedToTransit} days per week`}
              onChange={(e) => updateField('carDaysSwitchedToTransit', Number(e.target.value))}
              className="mt-2 w-full accent-emerald-600"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Short Vehicle Trips Eliminated via Errand Chaining:{' '}
            <strong className="font-mono-num text-slate-900 dark:text-white">
              {inputs.shortTripsEliminatedPerWeek} trips/wk
            </strong>
            <input
              type="range"
              min={0}
              max={14}
              step={1}
              value={inputs.shortTripsEliminatedPerWeek}
              aria-valuetext={`${inputs.shortTripsEliminatedPerWeek} trips per week`}
              onChange={(e) => updateField('shortTripsEliminatedPerWeek', Number(e.target.value))}
              className="mt-2 w-full accent-emerald-600"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Energy-Efficient Appliance / LED Usage:{' '}
            <strong className="font-mono-num text-slate-900 dark:text-white">
              {inputs.efficientApplianceHoursPerDay} hrs/day
            </strong>
            <input
              type="range"
              min={0}
              max={12}
              step={1}
              value={inputs.efficientApplianceHoursPerDay}
              aria-valuetext={`${inputs.efficientApplianceHoursPerDay} hours per day`}
              onChange={(e) => updateField('efficientApplianceHoursPerDay', Number(e.target.value))}
              className="mt-2 w-full accent-emerald-600"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Cooling/Heating Thermostat Moderation:{' '}
            <strong className="font-mono-num text-slate-900 dark:text-white">
              {inputs.thermostatAdjustmentDegC} °C
            </strong>
            <input
              type="range"
              min={0}
              max={4}
              step={0.5}
              value={inputs.thermostatAdjustmentDegC}
              aria-valuetext={`${inputs.thermostatAdjustmentDegC} degrees Celsius`}
              onChange={(e) => updateField('thermostatAdjustmentDegC', Number(e.target.value))}
              className="mt-2 w-full accent-emerald-600"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Plant-Forward Household Meals:{' '}
            <strong className="font-mono-num text-slate-900 dark:text-white">
              {inputs.renewableOrLowCarbonMealsPerWeek} meals/wk
            </strong>
            <input
              type="range"
              min={0}
              max={14}
              step={1}
              value={inputs.renewableOrLowCarbonMealsPerWeek}
              aria-valuetext={`${inputs.renewableOrLowCarbonMealsPerWeek} meals per week`}
              onChange={(e) => updateField('renewableOrLowCarbonMealsPerWeek', Number(e.target.value))}
              className="mt-2 w-full accent-emerald-600"
            />
          </label>
        </section>

        {/* Right: Results, Chart & Breakdown */}
        <section className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Monthly CO₂ Reduction
              </p>
              <p className="mt-1 font-mono-num text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
                {result ? `${result.monthlyCo2SavedKg} kg` : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {calculating ? 'Updating...' : 'Estimated monthly drop'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Yearly CO₂ Reduction
              </p>
              <p className="mt-1 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
                {result ? `${result.yearlyCo2SavedKg} kg` : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                ~{result?.percentReduction ?? 0}% below baseline
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Urban Tree Equivalence
              </p>
              <p className="mt-1 font-mono-num text-2xl font-extrabold text-sky-700 dark:text-sky-400">
                {result ? result.equivalentTreesPlanted : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Mature trees / yr (~21 kg each)
              </p>
            </div>
          </div>

          {/* Baseline Comparison Bar Chart */}
          {result && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Annual Footprint Comparison (kg CO₂e / year)
                </h2>
              </div>

              <div className="mt-4 h-44 w-full" role="img" aria-label="Annual household CO2 comparison chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} layout="vertical" margin={{ top: 5, right: 24, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={135}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <Tooltip />
                    <Bar dataKey="kgCo2" name="Annual kg CO₂e" fill="#10B981" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Breakdown & Methodology */}
          {result && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Category Breakdown & Assumptions
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <tr>
                      <th className="py-2 font-semibold">Habit Change</th>
                      <th className="py-2 text-right font-semibold">Monthly</th>
                      <th className="py-2 text-right font-semibold">Yearly</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {result.breakdown.map((row) => (
                      <tr key={row.category}>
                        <td className="py-2.5 pr-4">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {row.category}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {row.assumption}
                          </p>
                        </td>
                        <td className="py-2.5 text-right font-mono-num font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                          {row.monthlyKgCo2} kg
                        </td>
                        <td className="py-2.5 text-right font-mono-num font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          {row.yearlyKgCo2} kg
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Calculation Methodology</span>
                </p>
                <ul className="mt-1.5 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {result.methodologyNotes.map((note, idx) => (
                    <li key={idx}>· {note}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
