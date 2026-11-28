import {
  ArrowRight,
  Bot,
  CalendarClock,
  Leaf,
  ShieldCheck,
  Wind,
} from 'lucide-react';
import type { EnvironmentalData, NavSection } from '../types/airaware';
import { HeroSkylineIllustration } from './CityAirArt';

interface LandingViewProps {
  env: EnvironmentalData | null;
  onNavigate: (section: NavSection) => void;
}

const CAPABILITY_PILLARS = [
  {
    number: '01',
    title: 'Real-Time Environmental Telemetry',
    description:
      'Live US EPA AQI, PM2.5, PM10, trace gases, and wind dispersion via Open-Meteo with explicit live, cached, and fallback provenance.',
    target: 'home' as NavSection,
    ctaLabel: 'Open Live Dashboard',
    icon: Wind,
  },
  {
    number: '02',
    title: 'Grounded Gemini AI Guidance',
    description:
      'Ask everyday family questions and receive structured recommendations, low-budget options, sensor limitations, and non-diagnostic health notes.',
    target: 'assistant' as NavSection,
    ctaLabel: 'Consult AI Assistant',
    icon: Bot,
  },
  {
    number: '03',
    title: 'Schedule-Aware Daily Planning',
    description:
      'Align school departures, commutes, window ventilation, and indoor exercise alternatives around hourly winter smog peaks.',
    target: 'planner' as NavSection,
    ctaLabel: 'Build Daily Routine',
    icon: CalendarClock,
  },
  {
    number: '04',
    title: 'Exposure Protection vs. CO₂ Impact',
    description:
      'Separates immediate personal PM2.5 filtration from multi-year household CO₂ emission reductions with transparent emission factors.',
    target: 'calculator' as NavSection,
    ctaLabel: 'Calculate Carbon Drop',
    icon: Leaf,
  },
];

/**
 * Editorial overview and mission landing page framing the urban winter smog problem and core companion modules.
 */
export function LandingView({ env, onNavigate }: LandingViewProps) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Hero Section */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
            <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">
              Urban Air Quality Assistant · Overview
            </p>
            <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl text-balance">
              Turning Raw AQI Numbers Into Safer Daily Family Decisions
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Severe winter temperature inversions and urban traffic haze leave families guessing when to open windows, walk to school, or run filtration. AirAware AI bridges live atmospheric telemetry with evidence-based guidance tailored to your household setup and budget.
            </p>

            {env && (
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-slate-100 py-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                <span>
                  Active City:{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    {env.location.name}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  US AQI <strong className="text-slate-900 dark:text-white">{env.aqi}</strong> ({env.severity.shortLabel})
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  PM2.5 <strong className="text-slate-900 dark:text-white">{env.pollutants.pm25}</strong> µg/m³
                </span>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 whitespace-nowrap"
              >
                <span>Go to Live Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Personalize Household Profile</span>
              </button>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-5 bg-gradient-to-br from-sky-50 to-emerald-50 dark:from-slate-800 dark:to-emerald-950/30">
            <HeroSkylineIllustration />
          </div>
        </div>
      </section>

      {/* 4 Core Pillars */}
      <section aria-label="Core platform capabilities" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {CAPABILITY_PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <article
              key={pillar.number}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-xs font-semibold text-slate-400 dark:text-slate-500">
                    {pillar.number}
                  </span>
                  <Icon className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                </div>
                <h2 className="font-display mt-3 text-lg font-bold text-slate-900 dark:text-white">
                  {pillar.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {pillar.description}
                </p>
              </div>
              <div className="mt-5 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onNavigate(pillar.target)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
                >
                  <span>{pillar.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Responsible AI & Scientific Rigor Summary */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Scientific Transparency & Privacy Commitments
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              Proven Indoor Interventions
            </p>
            <p className="mt-1">
              Prioritizes HEPA filtration, DIY Corsi-Rosenthal MERV-13 cubes, and kitchen exhaust over unverified claims like relying on houseplants for PM2.5 removal.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              Honest Data Provenance
            </p>
            <p className="mt-1">
              Every reading is tagged as Live Station Grid, Cached (10m), or Offline Baseline Estimate—and Gemini never invents measurements or medical diagnoses.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              Privacy-First Personalization
            </p>
            <p className="mt-1">
              Stores only commute, schedule, and filtration preferences under an opaque household ID, with one-click server deletion anytime.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
