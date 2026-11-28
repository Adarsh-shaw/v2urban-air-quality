import { useState, type FormEvent } from 'react';
import { BellRing, CheckCircle2, Settings, Trash2, UserCheck } from 'lucide-react';
import type {
  ActivityPreference,
  LifestyleType,
  TransportType,
  UserProfile,
} from '../types/airaware';

interface ProfileSettingsViewProps {
  profile: UserProfile;
  hasSavedProfile: boolean;
  onSaveProfile: (updated: Partial<UserProfile>) => Promise<void>;
  onDeleteProfile: () => Promise<void>;
}

const PRIORITY_OPTIONS = [
  { id: 'children_safety', label: 'Protecting children & school commutes' },
  { id: 'elderly_care', label: 'Supporting older family members' },
  { id: 'low_budget_solutions', label: 'Prioritizing zero/low-cost air tips' },
  { id: 'carbon_reduction', label: 'Lowering household carbon emissions' },
];

const SENSITIVITY_OPTIONS = [
  { id: 'asthma_sensitivity', label: 'Asthma or airway sensitivity' },
  { id: 'seasonal_allergies', label: 'Dust & pollen allergies' },
  { id: 'cardio_caution', label: 'Extra caution during heavy exertion' },
];

export function ProfileSettingsView({
  profile,
  hasSavedProfile,
  onSaveProfile,
  onDeleteProfile,
}: ProfileSettingsViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [lifestyle, setLifestyle] = useState<LifestyleType>(profile.lifestyle);
  const [primaryTransport, setPrimaryTransport] = useState<TransportType>(
    profile.primaryTransport
  );
  const [activityPreference, setActivityPreference] = useState<ActivityPreference>(
    profile.activityPreference
  );
  const [householdPriorities, setHouseholdPriorities] = useState<string[]>(
    profile.householdPriorities
  );
  const [healthSensitivities, setHealthSensitivities] = useState<string[]>(
    profile.healthSensitivities
  );
  const [hasHepaPurifier, setHasHepaPurifier] = useState(
    profile.householdResources.hasHepaPurifier
  );
  const [hasExhaustFan, setHasExhaustFan] = useState(
    profile.householdResources.hasExhaustFan
  );
  const [budgetTier, setBudgetTier] = useState<'low' | 'moderate' | 'flexible'>(
    profile.householdResources.budgetTier
  );
  const [morningDeparture, setMorningDeparture] = useState(
    profile.workSchoolSchedule.morningDeparture
  );
  const [eveningReturn, setEveningReturn] = useState(
    profile.workSchoolSchedule.eveningReturn
  );
  const [alertThresholdAqi, setAlertThresholdAqi] = useState<number>(
    profile.alertThresholdAqi ?? 150
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(
    profile.notificationsEnabled ?? false
  );

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleToggleNotifications = async () => {
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      return;
    }
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        const perm = await Notification.requestPermission();
        if (perm === 'denied') {
          setStatusMsg('Browser notifications were blocked. In-app alerts remain active.');
        }
      } catch {
        // Ignore if browser restricts permission prompt
      }
    }
    setNotificationsEnabled(true);
  };

  const toggleItem = (list: string[], setter: (v: string[]) => void, id: string) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await onSaveProfile({
        displayName: displayName.trim() || 'Household Profile',
        lifestyle,
        primaryTransport,
        activityPreference,
        householdPriorities,
        healthSensitivities,
        householdResources: {
          hasHepaPurifier,
          hasExhaustFan,
          budgetTier,
        },
        workSchoolSchedule: {
          morningDeparture,
          eveningReturn,
        },
        alertThresholdAqi,
        notificationsEnabled,
      });
      setStatusMsg('Household preferences saved and applied across AI guidance & routines.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      await onDeleteProfile();
      setConfirmDelete(false);
      setStatusMsg('Saved preferences deleted from server storage. Default baseline restored.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-400">
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span>Household Personalization & Privacy</span>
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              Tailor AirAware AI to Your Family
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              We collect only essential lifestyle and home resource preferences—never sensitive PII or medical records. You can edit or delete preferences anytime.
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            <span>{hasSavedProfile ? 'Saved Profile Active' : 'Default Baseline'}</span>
          </span>
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Household / Profile Label
            <input
              type="text"
              maxLength={40}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Daily Lifestyle
            <select
              value={lifestyle}
              onChange={(e) => setLifestyle(e.target.value as LifestyleType)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="family_with_kids">Family with school-age children</option>
              <option value="daily_commuter">Daily office commuter</option>
              <option value="remote_worker">Work-from-home household</option>
              <option value="senior_household">Household with older adults</option>
              <option value="student">Student / campus commuter</option>
              <option value="outdoor_fitness">Regular outdoor runner / cyclist</option>
            </select>
          </label>

          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Primary Transportation
            <select
              value={primaryTransport}
              onChange={(e) => setPrimaryTransport(e.target.value as TransportType)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="public_transit">Public Transit (Metro / Bus / Rail)</option>
              <option value="private_car">Private Car</option>
              <option value="two_wheeler">Two-Wheeler / Scooter</option>
              <option value="walking_cycling">Walking / Cycling</option>
              <option value="ev_hybrid">Electric / Hybrid Vehicle</option>
              <option value="mixed">Mixed Modes</option>
            </select>
          </label>

          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Activity Timing Preference
            <select
              value={activityPreference}
              onChange={(e) => setActivityPreference(e.target.value as ActivityPreference)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="balanced">Balanced indoor & outdoor</option>
              <option value="mostly_indoor">Mostly indoor routines</option>
              <option value="outdoor_morning">Prefer morning outdoor exercise</option>
              <option value="outdoor_evening">Prefer evening outdoor walks</option>
            </select>
          </label>

          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Typical Morning Departure
            <input
              type="time"
              value={morningDeparture}
              onChange={(e) => setMorningDeparture(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Typical Evening Return
            <input
              type="time"
              value={eveningReturn}
              onChange={(e) => setEveningReturn(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
        </div>

        {/* Household Resources */}
        <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Available Home Resources & Budget
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={hasHepaPurifier}
                onChange={(e) => setHasHepaPurifier(e.target.checked)}
                className="h-4 w-4 accent-sky-600"
              />
              <span>Have HEPA Air Purifier</span>
            </label>

            <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={hasExhaustFan}
                onChange={(e) => setHasExhaustFan(e.target.checked)}
                className="h-4 w-4 accent-sky-600"
              />
              <span>Have Kitchen Exhaust Fan</span>
            </label>

            <select
              aria-label="Solution budget tier"
              value={budgetTier}
              onChange={(e) =>
                setBudgetTier(e.target.value as 'low' | 'moderate' | 'flexible')
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="low">Budget: Low-Cost / DIY Focus</option>
              <option value="moderate">Budget: Moderate</option>
              <option value="flexible">Budget: Flexible</option>
            </select>
          </div>
        </div>

        {/* Hyperlocal AQI Alerts & Threshold */}
        <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <BellRing className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Hyperlocal Pollution Alert Threshold
            </h2>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Notify when local AQI reaches:{' '}
              <strong className="font-mono-num text-slate-900 dark:text-white">
                {alertThresholdAqi}
              </strong>
              <input
                type="range"
                min={50}
                max={300}
                step={10}
                value={alertThresholdAqi}
                aria-valuetext={`US AQI ${alertThresholdAqi}`}
                onChange={(e) => setAlertThresholdAqi(Number(e.target.value))}
                className="mt-2 w-full accent-sky-600"
              />
            </label>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Personalized AQI Notifications
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={notificationsEnabled}
                onClick={() => void handleToggleNotifications()}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  notificationsEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                }`}
              >
                {notificationsEnabled ? 'Enabled' : 'Off'}
              </button>
            </div>
          </div>
        </div>

        {/* Priorities & Optional Sensitivities */}
        <div className="grid grid-cols-1 gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2 dark:border-slate-800">
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Household Priorities
            </h2>
            <div className="mt-2.5 space-y-2">
              {PRIORITY_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300"
                >
                  <input
                    type="checkbox"
                    checked={householdPriorities.includes(opt.id)}
                    onChange={() =>
                      toggleItem(householdPriorities, setHouseholdPriorities, opt.id)
                    }
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Optional Comfort / Sensitivity Preferences
            </h2>
            <div className="mt-2.5 space-y-2">
              {SENSITIVITY_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300"
                >
                  <input
                    type="checkbox"
                    checked={healthSensitivities.includes(opt.id)}
                    onChange={() =>
                      toggleItem(healthSensitivities, setHealthSensitivities, opt.id)
                    }
                    className="h-4 w-4 accent-sky-600"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Save & Delete Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete Saved Preferences</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  disabled={saving}
                  className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
}
