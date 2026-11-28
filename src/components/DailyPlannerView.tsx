import { useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Clock,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Sunrise,
  Wind,
} from 'lucide-react';
import { generateAIRoutineApi } from '../services/api';
import type { DailyRoutinePlan, EnvironmentalData, UserProfile } from '../types/airaware';

interface DailyPlannerViewProps {
  env: EnvironmentalData | null;
  profile: UserProfile;
  plan: DailyRoutinePlan | null;
  onPlanUpdated: (plan: DailyRoutinePlan) => void;
  onGoToProfile: () => void;
}

export function DailyPlannerView({
  env,
  profile,
  plan,
  onPlanUpdated,
  onGoToProfile,
}: DailyPlannerViewProps) {
  const [departure, setDeparture] = useState(profile.workSchoolSchedule.morningDeparture);
  const [returnTime, setReturnTime] = useState(profile.workSchoolSchedule.eveningReturn);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateAI = async () => {
    if (!env) return;
    setLoading(true);
    setError(null);
    try {
      const updated = await generateAIRoutineApi({
        location: env.location,
        profileId: profile.profileId,
        profileOverride: {
          ...profile,
          workSchoolSchedule: {
            morningDeparture: departure,
            eveningReturn: returnTime,
          },
        },
      });
      onPlanUpdated(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate AI routine right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  const periodIcon = (period: 'Morning' | 'Afternoon' | 'Evening') => {
    if (period === 'Morning') return Sunrise;
    if (period === 'Afternoon') return Sun;
    return Moon;
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-400">
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              <span>Personalized Daily Routine Planner</span>
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              Smart Schedule for {env?.location.name ?? profile.city.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Tailored to your household lifestyle ({profile.lifestyle.replace(/_/g, ' ')}), transport ({profile.primaryTransport.replace(/_/g, ' ')}), and current AQI ({env?.aqi ?? '—'}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGoToProfile}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              Edit Household Profile
            </button>
            <button
              type="button"
              onClick={handleGenerateAI}
              disabled={loading || !env}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-50 whitespace-nowrap"
            >
              <Sparkles className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Generating AI Plan...' : 'Generate Gemini AI Plan'}</span>
            </button>
          </div>
        </div>

        {/* Schedule Override Bar */}
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3 dark:border-slate-800">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Morning Departure
            <input
              type="time"
              value={departure}
              onChange={(e) => setDeparture(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono-num text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Evening Return
            <input
              type="time"
              value={returnTime}
              onChange={(e) => setReturnTime(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono-num text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <div className="flex flex-col justify-end text-xs text-slate-600 dark:text-slate-400">
            <p className="font-semibold text-slate-900 dark:text-white">Active Resources</p>
            <p className="mt-1">
              {profile.householdResources.hasHepaPurifier ? 'HEPA Purifier' : 'No HEPA Purifier'} ·{' '}
              {profile.householdResources.hasExhaustFan ? 'Kitchen Exhaust' : 'Natural Venting'} ·{' '}
              Budget: {profile.householdResources.budgetTier}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Timing Windows Summary */}
      {plan && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>Best Outdoor Window</span>
              </div>
              <p className="font-display mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                {plan.bestOutdoorWindow}
              </p>
            </div>

            <div className="rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 dark:border-rose-900/60 dark:bg-rose-950/30">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-800 dark:text-rose-300">
                <Shield className="h-4 w-4" aria-hidden="true" />
                <span>Peak Smog Window to Minimize</span>
              </div>
              <p className="font-display mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                {plan.avoidWindow}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <Wind className="h-4 w-4" aria-hidden="true" />
                <span>Plan Source</span>
              </div>
              <p className="font-display mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                {plan.source === 'gemini' ? 'Gemini AI Personalized Plan' : 'Instant Rule-Based Preview'}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{plan.confidenceNote}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              <span className="font-semibold text-slate-900 dark:text-white">Daily Brief: </span>
              {plan.summary}
            </p>
          </div>

          {/* 3 Time Blocks */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {plan.blocks.map((block) => {
              const Icon = periodIcon(block.period);
              return (
                <article
                  key={block.period}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                            {block.period}
                          </h2>
                          <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                            {block.timeRange}
                          </p>
                        </div>
                      </div>
                    </div>

                    <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                      {block.title}
                    </h3>

                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {block.actions.map((act, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1 font-mono-num text-[11px] font-bold text-sky-600 dark:text-sky-400">
                            0{idx + 1}.
                          </span>
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                    <p className="text-slate-700 dark:text-slate-300">
                      <span className="font-semibold text-slate-900 dark:text-white">Exposure Guard: </span>
                      {block.exposureTip}
                    </p>
                    <p className="text-emerald-700 dark:text-emerald-400">
                      <span className="font-semibold">Low-Emission Swap: </span>
                      {block.lowEmissionAlternative}
                    </p>
                    <p className="text-sky-700 dark:text-sky-400">
                      <span className="font-semibold">Ventilation: </span>
                      {block.ventilationGuidance}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
