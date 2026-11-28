import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Home,
  Info,
  ShieldCheck,
  Sprout,
  Wind,
} from 'lucide-react';
import type { EnvironmentalData, UserProfile } from '../types/airaware';

interface IndoorOptimizerViewProps {
  env: EnvironmentalData | null;
  profile: UserProfile;
}

type EvidenceFilter = 'all' | 'strong_evidence' | 'low_budget' | 'myths';

interface IndoorTip {
  id: string;
  title: string;
  category: 'strong_evidence' | 'low_budget' | 'myths';
  evidenceGrade: 'Strong Scientific Evidence' | 'Practical Low-Cost Mitigation' | 'Common Myth / Limited Evidence';
  summary: string;
  actionableSteps: string[];
  limitations: string;
  estimatedCost: string;
}

const INDOOR_GUIDANCE: IndoorTip[] = [
  {
    id: 'hepa-filtration',
    title: 'True HEPA (H13/H14) Portable Air Purifiers',
    category: 'strong_evidence',
    evidenceGrade: 'Strong Scientific Evidence',
    summary:
      'True HEPA filters physically capture >=99.97% of 0.3-micron particulates, rapidly lowering indoor PM2.5 in closed bedrooms.',
    actionableSteps: [
      'Match CADR (Clean Air Delivery Rate) to room size—place the unit in the room where family members sleep longest.',
      'Keep bedroom doors and exterior windows closed while running on medium or auto speed overnight.',
      'Avoid units with built-in ozone ionizers or UV plasma modes, which can generate irritating ozone.',
    ],
    limitations:
      'HEPA captures particulates (PM2.5/PM10/pollen) effectively, but requires substantial activated carbon pellets to reduce gaseous VOCs or NO2.',
    estimatedCost: 'Moderate to High ($70–$220 + filter replacements)',
  },
  {
    id: 'corsi-rosenthal-diy',
    title: 'DIY Box Fan + MERV-13 Filter Cube (Corsi-Rosenthal Box)',
    category: 'low_budget',
    evidenceGrade: 'Strong Scientific Evidence',
    summary:
      'A standard 20-inch box fan taped to MERV-13 furnace filters delivers HEPA-comparable PM2.5 removal at a fraction of commercial purifier cost.',
    actionableSteps: [
      'Seal 4 (or 1–2) MERV-13 pleated filters cleanly to the intake side of a standard box fan using cardboard shroud and duct tape.',
      'Ensure zero air gaps around the tape seams so air is forced through the filter media.',
      'Replace filter panels every 2–3 months during heavy winter smog.',
    ],
    limitations:
      'Louder than inverter HEPA purifiers and uses slightly more electricity (~50–70W), though safe and peer-reviewed for emergency PM2.5 reduction.',
    estimatedCost: 'Low Budget ($25–$45 total)',
  },
  {
    id: 'kitchen-exhaust',
    title: 'Kitchen Exhaust Hoods & Clean Cooking Habits',
    category: 'strong_evidence',
    evidenceGrade: 'Strong Scientific Evidence',
    summary:
      'High-heat frying, gas stoves, and incense/solid fuels often spike indoor PM2.5 and NO2 higher than outdoor winter smog.',
    actionableSteps: [
      'Always turn on a vented kitchen exhaust hood before igniting gas burners and leave it running 10 minutes after cooking.',
      'Use pot lids, pressure cookers, electric kettles, or induction cooktops where available to cut indoor NO2 and ultrafine aerosols.',
      'Avoid burning indoor incense sticks, mosquito coils, or scented candles during poor AQI days.',
    ],
    limitations:
      'Recirculating kitchen hoods without an exterior vent duct only trap grease, not NO2 or fine smoke—crack a kitchen window slightly while cooking if unvented.',
    estimatedCost: 'Free to Low Cost',
  },
  {
    id: 'wet-mopping-sealing',
    title: 'Wet Mopping & Low-Cost Draft Sealing',
    category: 'low_budget',
    evidenceGrade: 'Practical Low-Cost Mitigation',
    summary:
      'Dry sweeping and feather dusting kick settled coarse dust and attached heavy metals back into breathing height.',
    actionableSteps: [
      'Switch exclusively to damp microfiber mopping and wet-wiping windowsills.',
      'Place rolled damp towels or adhesive foam weatherstripping along leaky wooden window frames and exterior door thresholds during smog nights.',
      'Leave outdoor shoes at the entrance foyer to stop tracking street brake dust inside.',
    ],
    limitations:
      'Reduces settled dust resuspension and outdoor infiltration rate, though it cannot remove already airborne PM2.5 without filtration.',
    estimatedCost: 'Free / Under $5',
  },
  {
    id: 'houseplants-myth',
    title: 'Indoor Houseplants for Smog & PM2.5 Removal',
    category: 'myths',
    evidenceGrade: 'Common Myth / Limited Evidence',
    summary:
      'Popular claims that 2–3 indoor plants purify a room come from sealed laboratory chamber tests—not real homes with normal air exchange.',
    actionableSteps: [
      'Keep houseplants for psychological well-being and visual calm, NOT as a substitute for filtration or ventilation.',
      'Peer-reviewed building science estimates you would need 100+ plants per square meter to match a single mechanical air purifier.',
      'Wipe plant leaves gently with a damp cloth and avoid overwatering, as damp potting soil can breed indoor mold spores.',
    ],
    limitations:
      'Houseplants provide negligible real-world PM2.5 or VOC removal inside residential apartments. Do not rely on plants to protect children or seniors during severe smog.',
    estimatedCost: 'Ineffective for PM2.5 filtration',
  },
];

export function IndoorOptimizerView({ env, profile }: IndoorOptimizerViewProps) {
  const [filter, setFilter] = useState<EvidenceFilter>('all');
  const [checkedIds, setCheckedIds] = useState<string[]>(['kitchen-exhaust', 'wet-mopping-sealing']);

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const aqi = env?.aqi ?? 140;
  const ventilationStatus =
    aqi <= 50
      ? {
          title: 'Open Windows Freely for Natural Cross-Ventilation',
          detail: `Outdoor AQI is ${aqi} (Good). Flush indoor CO2 and cooking fumes by opening opposite windows.`,
          tone: 'emerald',
        }
      : aqi <= 115
      ? {
          title: 'Timed Midday Ventilation Only (15–20 Minutes)',
          detail: `Outdoor AQI is ${aqi}. Keep windows shut during morning/evening traffic rush, and open briefly around 1 PM–3 PM.`,
          tone: 'amber',
        }
      : {
          title: 'Keep Windows Sealed · Prioritize Indoor Filtration',
          detail: `Outdoor AQI is ${aqi} (${env?.severity.shortLabel ?? 'Poor'}). Avoid prolonged natural ventilation; run ${
            profile.householdResources.hasHepaPurifier ? 'your HEPA purifier' : 'a DIY MERV-13 fan filter'
          } and kitchen exhaust.`,
          tone: 'rose',
        };

  const visibleTips = INDOOR_GUIDANCE.filter((t) =>
    filter === 'all' ? true : t.category === filter
  );

  return (
    <div className="space-y-5">
      {/* Header & Live Ventilation Recommendation */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-700 dark:text-cyan-400">
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Indoor Air Quality Optimizer</span>
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              Evidence-Based Home Protection
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Practical filtration, ventilation timing, and low-budget safeguards—clearly distinguishing proven physics from common myths.
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 px-4 py-3 text-right dark:bg-slate-800/70">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Checklist Progress
            </p>
            <p className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
              {checkedIds.length} / {INDOOR_GUIDANCE.length - 1} Proven Habits
            </p>
          </div>
        </div>

        {/* Dynamic Ventilation Banner */}
        <div
          className={`mt-5 flex items-start gap-3 rounded-2xl border p-4 ${
            ventilationStatus.tone === 'emerald'
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100'
              : ventilationStatus.tone === 'amber'
              ? 'border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100'
              : 'border-rose-200 bg-rose-50/70 text-rose-950 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-100'
          }`}
        >
          <Wind className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-display text-sm font-bold">{ventilationStatus.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed opacity-90">{ventilationStatus.detail}</p>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All Guidance' },
              { id: 'strong_evidence', label: 'High-Evidence Methods' },
              { id: 'low_budget', label: 'Low-Budget Solutions' },
              { id: 'myths', label: 'Myths vs. Evidence' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-slate-900 text-white dark:bg-sky-600'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {visibleTips.map((tip) => {
          const isMyth = tip.category === 'myths';
          const isChecked = checkedIds.includes(tip.id);

          return (
            <article
              key={tip.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 ${
                isMyth
                  ? 'border-amber-200 bg-amber-50/40 dark:border-amber-900/50 dark:bg-amber-950/20'
                  : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    {isMyth ? (
                      <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    ) : tip.category === 'strong_evidence' ? (
                      <FlaskConical className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    )}
                    <span
                      className={
                        isMyth
                          ? 'text-amber-800 dark:text-amber-300'
                          : 'text-slate-600 dark:text-slate-400'
                      }
                    >
                      {tip.evidenceGrade} · {tip.estimatedCost}
                    </span>
                  </div>

                  {!isMyth && (
                    <button
                      type="button"
                      onClick={() => toggleCheck(tip.id)}
                      aria-pressed={isChecked}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isChecked
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isChecked ? 'Active at Home' : 'Mark Active'}</span>
                    </button>
                  )}
                </div>

                <h2 className="font-display mt-2.5 text-lg font-bold text-slate-900 dark:text-white">
                  {tip.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {tip.summary}
                </p>

                <ul className="mt-3.5 space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {tip.actionableSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      {isMyth ? (
                        <Sprout className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                      )}
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-slate-700 dark:text-slate-200">
                    Limitation:{' '}
                  </strong>
                  {tip.limitations}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
