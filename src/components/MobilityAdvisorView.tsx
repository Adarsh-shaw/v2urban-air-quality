import { useState } from 'react';
import {
  AlertTriangle,
  Bike,
  Bus,
  Car,
  CheckCircle2,
  GitMerge,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import type { EnvironmentalData, UserProfile } from '../types/airaware';

interface MobilityAdvisorViewProps {
  env: EnvironmentalData | null;
  profile: UserProfile;
}

interface MobilityOption {
  id: string;
  mode: string;
  icon: typeof Bus;
  co2PerKm: number;
  exposureLevel: 'Lower Exposure' | 'Moderate Exposure' | 'Elevated Exposure';
  suitabilityNote: string;
  safetyCaveat: string;
  recommendedNow: boolean;
}

export function MobilityAdvisorView({ env, profile }: MobilityAdvisorViewProps) {
  const [distanceKm, setDistanceKm] = useState(8);
  const [roundTrip, setRoundTrip] = useState(true);
  const [tripsPerWeek, setTripsPerWeek] = useState(5);

  const aqi = env?.aqi ?? 135;
  const highPollution = aqi >= 151;
  const moderatePollution = aqi >= 101 && aqi < 151;

  const effectiveKm = roundTrip ? distanceKm * 2 : distanceKm;
  const baselineCarCo2PerTrip = effectiveKm * 0.192;

  const options: MobilityOption[] = [
    {
      id: 'metro-bus',
      mode: 'Metro Rail / Electric Bus',
      icon: Bus,
      co2PerKm: 0.068,
      exposureLevel: 'Lower Exposure',
      suitabilityNote:
        'Closed-cabin metro carriages and electric buses cut per-person emissions by ~65% while shielding commuters from direct tailpipe exhaust.',
      safetyCaveat: highPollution
        ? 'Wear an N95/FFP2 respirator at open platforms and bus stops.'
        : 'Ideal daily commuter choice for medium to long distances.',
      recommendedNow: true,
    },
    {
      id: 'carpool',
      mode: '3-Person Carpool / Shared EV',
      icon: Car,
      co2PerKm: 0.064,
      exposureLevel: 'Lower Exposure',
      suitabilityNote:
        'Sharing a single car across 3 commuters cuts emissions per rider by 67%. Set cabin ventilation to Recirculate inside heavy traffic.',
      safetyCaveat:
        'Check cabin air filter cleanliness every 6 months; recirculate air only for 20–30 min intervals to prevent CO2 buildup.',
      recommendedNow: true,
    },
    {
      id: 'ev-scooter',
      mode: 'Electric Mobility (EV / E-Shuttle)',
      icon: Zap,
      co2PerKm: 0.055,
      exposureLevel: highPollution ? 'Elevated Exposure' : 'Moderate Exposure',
      suitabilityNote:
        'Eliminates street-level tailpipe NO2 and PM2.5 completely, reducing neighborhood curbside pollution.',
      safetyCaveat:
        'Open two-wheelers expose riders directly to traffic plumes—use a sealed N95 mask under helmet when AQI exceeds 100.',
      recommendedNow: !highPollution,
    },
    {
      id: 'walk-cycle',
      mode: 'Walking & Cycling (Active Mobility)',
      icon: Bike,
      co2PerKm: 0,
      exposureLevel: highPollution ? 'Elevated Exposure' : 'Moderate Exposure',
      suitabilityNote:
        'Zero operational tailpipe emissions and zero fuel cost for short trips under 4 km.',
      safetyCaveat: highPollution
        ? `Not recommended for vigorous cycling right now (AQI ${aqi} is Unhealthy). Higher breathing rates draw deeper PM2.5 into lungs—choose metro/enclosed transit instead.`
        : moderatePollution
        ? 'Prefer quiet green side-streets over busy arterial roads and limit brisk exertion.'
        : 'Great air quality today—choose shaded side-streets for walking or cycling.',
      recommendedNow: !highPollution,
    },
    {
      id: 'errand-chain',
      mode: 'Consolidated One-Trip Errand Chaining',
      icon: GitMerge,
      co2PerKm: 0.11,
      exposureLevel: 'Lower Exposure',
      suitabilityNote:
        'Grouping grocery, school, and pharmacy stops into one warm-engine loop cuts cold-start catalytic emissions by ~35–45%.',
      safetyCaveat:
        'Cold-start engines emit disproportionately higher hydrocarbons and CO in the first 3 km.',
      recommendedNow: true,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header + Trip Calculator Controls */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Bus className="h-4 w-4" aria-hidden="true" />
              <span>Sustainable Mobility Advisor</span>
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              Safer & Lower-Emission Routes
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Balancing personal pollution exposure at AQI <strong className="font-mono-num text-slate-900 dark:text-white">{aqi}</strong> with transparent tailpipe CO₂ savings.
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">Your Profile Default: </span>
            {profile.primaryTransport.replace(/_/g, ' ')}
          </div>
        </div>

        {highPollution && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Safety Override Active (AQI {aqi}):</strong> Vigorous outdoor cycling or roadside jogging is discouraged today because elevated breathing rates increase PM2.5 dose. Enclosed transit or carpooling is prioritized below.
            </span>
          </div>
        )}

        {/* Interactive Trip Inputs */}
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3 dark:border-slate-800">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            One-Way Distance: <strong className="font-mono-num text-slate-900 dark:text-white">{distanceKm} km</strong>
            <input
              type="range"
              min={1}
              max={40}
              value={distanceKm}
              aria-valuetext={`${distanceKm} kilometers one way`}
              onChange={(e) => setDistanceKm(Number(e.target.value))}
              className="mt-2 w-full accent-sky-600"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Weekly Frequency: <strong className="font-mono-num text-slate-900 dark:text-white">{tripsPerWeek} days/wk</strong>
            <input
              type="range"
              min={1}
              max={7}
              value={tripsPerWeek}
              aria-valuetext={`${tripsPerWeek} days per week`}
              onChange={(e) => setTripsPerWeek(Number(e.target.value))}
              className="mt-2 w-full accent-sky-600"
            />
          </label>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Include Return Trip ({effectiveKm} km total)
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={roundTrip}
              onClick={() => setRoundTrip((v) => !v)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                roundTrip
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
              }`}
            >
              {roundTrip ? 'Round Trip' : 'One Way'}
            </button>
          </div>
        </div>
      </section>

      {/* Mobility Mode Comparison Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {options.map((opt) => {
          const Icon = opt.icon;
          const tripCo2 = effectiveKm * opt.co2PerKm;
          const weeklySavedVsCar = Math.max(0, (baselineCarCo2PerTrip - tripCo2) * tripsPerWeek);

          return (
            <article
              key={opt.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {opt.mode}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {opt.exposureLevel} ·{' '}
                        {opt.recommendedNow ? (
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            Suitable at current AQI
                          </span>
                        ) : (
                          <span className="font-semibold text-rose-700 dark:text-rose-400">
                            Use caution at AQI {aqi}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-mono-num text-lg font-bold text-emerald-700 dark:text-emerald-400">
                      -{weeklySavedVsCar.toFixed(1)} kg
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      CO₂/wk vs solo car
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {opt.suitabilityNote}
                </p>
              </div>

              <div className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                {opt.recommendedNow ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                )}
                <span className="text-slate-600 dark:text-slate-300">{opt.safetyCaveat}</span>
              </div>
            </article>
          );
        })}
      </div>

      {/* Assumptions Footer */}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Emission assumptions: Petrol passenger car baseline 0.192 kg CO₂/km; urban metro/bus blended 0.068 kg CO₂/passenger-km; 3-person carpool 0.064 kg CO₂/rider-km; shared EV ~0.055 kg CO₂/km grid-adjusted.
      </p>
    </div>
  );
}
