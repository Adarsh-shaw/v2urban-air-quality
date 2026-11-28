import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { BellRing, Sparkles, X } from 'lucide-react';
import { AIAssistantPanel } from './components/AIAssistantPanel';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';

const LandingView = lazy(() =>
  import('./components/LandingView').then((m) => ({ default: m.LandingView }))
);
const CommunityHubView = lazy(() =>
  import('./components/CommunityHubView').then((m) => ({ default: m.CommunityHubView }))
);
const DailyPlannerView = lazy(() =>
  import('./components/DailyPlannerView').then((m) => ({ default: m.DailyPlannerView }))
);
const ImpactCalculatorView = lazy(() =>
  import('./components/ImpactCalculatorView').then((m) => ({ default: m.ImpactCalculatorView }))
);
const IndoorOptimizerView = lazy(() =>
  import('./components/IndoorOptimizerView').then((m) => ({ default: m.IndoorOptimizerView }))
);
const MobilityAdvisorView = lazy(() =>
  import('./components/MobilityAdvisorView').then((m) => ({ default: m.MobilityAdvisorView }))
);
const ProfileSettingsView = lazy(() =>
  import('./components/ProfileSettingsView').then((m) => ({ default: m.ProfileSettingsView }))
);
import {
  calculateImpactApi,
  deleteProfileApi,
  fetchCommunityApi,
  fetchEnvironmentApi,
  fetchProfileApi,
  fetchRoutinePreviewApi,
  getOrCreateProfileId,
  saveProfileApi,
} from './services/api';
import type {
  CommunitySummary,
  DailyRoutinePlan,
  EnvironmentalData,
  ImpactInputs,
  ImpactResult,
  LocationInfo,
  NavSection,
  UserProfile,
} from './types/airaware';

const DEFAULT_CITY: LocationInfo = {
  id: 'kolkata-in',
  name: 'Kolkata',
  region: 'West Bengal',
  country: 'India',
  latitude: 22.5726,
  longitude: 88.3639,
};

const INITIAL_PROFILE: UserProfile = {
  profileId: 'hh_init_0001',
  displayName: 'Household Profile',
  city: DEFAULT_CITY,
  lifestyle: 'family_with_kids',
  primaryTransport: 'public_transit',
  activityPreference: 'balanced',
  householdPriorities: ['children_safety', 'low_budget_solutions', 'carbon_reduction'],
  healthSensitivities: [],
  householdResources: {
    hasHepaPurifier: false,
    hasExhaustFan: true,
    budgetTier: 'moderate',
  },
  workSchoolSchedule: {
    morningDeparture: '08:00',
    eveningReturn: '18:30',
  },
  alertThresholdAqi: 150,
  notificationsEnabled: false,
  updatedAt: new Date().toISOString(),
};

const INITIAL_IMPACT_INPUTS: ImpactInputs = {
  commuteKmPerDay: 14,
  carDaysSwitchedToTransit: 3,
  shortTripsEliminatedPerWeek: 3,
  efficientApplianceHoursPerDay: 4,
  thermostatAdjustmentDegC: 1.5,
  renewableOrLowCarbonMealsPerWeek: 4,
};

export default function App() {
  const [profileId] = useState<string>(() => getOrCreateProfileId());
  const [profile, setProfile] = useState<UserProfile>({ ...INITIAL_PROFILE, profileId });
  const [hasSavedProfile, setHasSavedProfile] = useState(false);
  const [dismissedOnboardingBanner, setDismissedOnboardingBanner] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dockedAssistantOpen, setDockedAssistantOpen] = useState(true);
  const [queuedAiPrompt, setQueuedAiPrompt] = useState<string | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('airaware_theme_v1') === 'dark';
    } catch {
      return false;
    }
  });

  const [env, setEnv] = useState<EnvironmentalData | null>(null);
  const [loadingEnv, setLoadingEnv] = useState(true);
  const [routinePlan, setRoutinePlan] = useState<DailyRoutinePlan | null>(null);
  const [impactInputs, setImpactInputs] = useState<ImpactInputs>(INITIAL_IMPACT_INPUTS);
  const [impactResult, setImpactResult] = useState<ImpactResult | null>(null);
  const [community, setCommunity] = useState<CommunitySummary | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('airaware_theme_v1', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage error
    }
  }, [darkMode]);

  const loadEnvironmentalContext = useCallback(
    async (loc: LocationInfo, currentProfile: UserProfile) => {
      setLoadingEnv(true);
      try {
        const envData = await fetchEnvironmentApi(loc);
        setEnv(envData);
        const preview = await fetchRoutinePreviewApi({
          location: loc,
          profile: currentProfile,
        });
        setRoutinePlan(preview);
      } catch {
        // Keep existing state if transient failure
      } finally {
        setLoadingEnv(false);
      }
    },
    []
  );

  const lastNotifiedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!env || !profile.notificationsEnabled) return;
    const threshold = profile.alertThresholdAqi ?? 150;
    if (env.aqi < threshold) return;

    const hourBucket = new Date().toISOString().slice(0, 13);
    const dedupKey = `${env.location.id}:${hourBucket}:${threshold}`;
    if (lastNotifiedKeyRef.current === dedupKey) return;
    lastNotifiedKeyRef.current = dedupKey;

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(`AirAware AI Alert · ${env.location.name}`, {
          body: `US AQI is ${env.aqi} (${env.severity.shortLabel}). Limit outdoor exertion and run indoor filtration.`,
        });
      } catch {
        // Ignore if environment disallows constructor
      }
    }
  }, [env, profile.notificationsEnabled, profile.alertThresholdAqi]);

  const refreshCommunity = useCallback(async () => {
    try {
      const summary = await fetchCommunityApi(undefined, profileId);
      setCommunity(summary);
    } catch {
      // Ignore transient error
    }
  }, [profileId]);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      let loadedProfile = { ...INITIAL_PROFILE, profileId };
      try {
        const profRes = await fetchProfileApi(profileId);
        if (active) {
          loadedProfile = profRes.profile;
          setProfile(profRes.profile);
          setHasSavedProfile(profRes.exists);
        }
      } catch {
        // Use baseline default
      }

      if (!active) return;
      await Promise.all([
        loadEnvironmentalContext(loadedProfile.city, loadedProfile),
        calculateImpactApi(INITIAL_IMPACT_INPUTS).then((res) => {
          if (active) setImpactResult(res);
        }),
        refreshCommunity(),
      ]);
    }
    void bootstrap();
    return () => {
      active = false;
    };
  }, [profileId, loadEnvironmentalContext, refreshCommunity]);

  const handleSelectLocation = async (loc: LocationInfo) => {
    const updatedProfile = { ...profile, city: loc };
    setProfile(updatedProfile);
    if (hasSavedProfile) {
      void saveProfileApi(profileId, { city: loc });
    }
    await loadEnvironmentalContext(loc, updatedProfile);
  };

  const handleSaveProfile = async (updated: Partial<UserProfile>) => {
    const saved = await saveProfileApi(profileId, { ...updated, city: profile.city });
    setProfile(saved);
    setHasSavedProfile(true);
    const preview = await fetchRoutinePreviewApi({ location: saved.city, profile: saved });
    setRoutinePlan(preview);
  };

  const handleDeleteProfile = async () => {
    await deleteProfileApi(profileId);
    const reset = { ...INITIAL_PROFILE, profileId };
    setProfile(reset);
    setHasSavedProfile(false);
    await loadEnvironmentalContext(reset.city, reset);
  };

  const handleQuickAskAI = (prompt: string) => {
    setQueuedAiPrompt(prompt);
    if (activeSection === 'home') {
      setDockedAssistantOpen(true);
    } else {
      setActiveSection('assistant');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-slate-900 dark:bg-[#0B111A] dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-sky-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <div className="flex min-h-screen">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            env={env}
            profile={profile}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            onSelectLocation={(loc) => void handleSelectLocation(loc)}
            onOpenMenu={() => setMobileMenuOpen(true)}
            onNavigate={setActiveSection}
          />

          <main id="main-content" className="flex-1 p-4 sm:p-6">
            {/* Personalized Threshold Alert Banner when enabled & exceeded */}
            {env &&
              profile.notificationsEnabled &&
              env.aqi >= (profile.alertThresholdAqi ?? 150) && (
                <div
                  role="alert"
                  className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-100"
                >
                  <div className="flex items-center gap-2.5">
                    <BellRing className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                    <span>
                      <strong>Threshold Alert ({env.location.name}):</strong> Local AQI is{' '}
                      <span className="font-mono-num font-bold">{env.aqi}</span> (above your{' '}
                      <span className="font-mono-num">{profile.alertThresholdAqi ?? 150}</span> alert setting). Prefer indoor filtration and N95/FFP2 protection outdoors.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('planner')}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap"
                  >
                    View Protective Plan
                  </button>
                </div>
              )}

            {/* Non-intrusive inline onboarding banner for first-time households */}
            {!hasSavedProfile && !dismissedOnboardingBanner && activeSection === 'home' && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-xs text-sky-950 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-100">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                  <span>
                    Personalize AirAware AI with your commute mode, household priorities, and home filtration setup for tailored smog alerts.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveSection('profile')}
                    className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 whitespace-nowrap"
                  >
                    Set Preferences
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissedOnboardingBanner(true)}
                    aria-label="Dismiss personalization prompt"
                    className="rounded-lg p-1 text-slate-500 hover:bg-sky-100 dark:text-slate-400 dark:hover:bg-sky-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            <ErrorBoundary onReset={() => setActiveSection('home')}>
              {activeSection === 'home' && (
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                  <div className={dockedAssistantOpen ? 'xl:col-span-8' : 'xl:col-span-12'}>
                    <DashboardView
                      env={env}
                      loadingEnv={loadingEnv}
                      onRefreshEnv={() => void loadEnvironmentalContext(profile.city, profile)}
                      routinePreview={routinePlan}
                      impactResult={impactResult}
                      community={community}
                      onNavigate={setActiveSection}
                      onQuickAskAI={handleQuickAskAI}
                    />

                    {!dockedAssistantOpen && (
                      <div className="mt-4 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setDockedAssistantOpen(true)}
                          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-sky-700"
                        >
                          <Sparkles className="h-4 w-4" />
                          <span>Open AI Assistant Panel</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {dockedAssistantOpen && (
                    <div className="xl:col-span-4">
                      <div className="xl:sticky xl:top-20 xl:h-[calc(100vh-6.5rem)]">
                        <AIAssistantPanel
                          mode="docked"
                          env={env}
                          location={profile.city}
                          profileId={profileId}
                          onCloseDocked={() => setDockedAssistantOpen(false)}
                          initialPrompt={queuedAiPrompt}
                          onConsumeInitialPrompt={() => setQueuedAiPrompt(null)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeSection === 'assistant' && (
                <div className="mx-auto max-w-4xl">
                  <AIAssistantPanel
                    mode="full"
                    env={env}
                    location={profile.city}
                    profileId={profileId}
                    initialPrompt={queuedAiPrompt}
                    onConsumeInitialPrompt={() => setQueuedAiPrompt(null)}
                  />
                </div>
              )}

              <Suspense
                fallback={
                  <div className="space-y-4 animate-pulse" role="status" aria-live="polite" aria-label="Loading module">
                    <div className="h-36 rounded-2xl bg-slate-200 dark:bg-slate-800" />
                    <div className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800" />
                  </div>
                }
              >
                {activeSection === 'overview' && (
                  <LandingView env={env} onNavigate={setActiveSection} />
                )}

                {activeSection === 'planner' && (
                  <DailyPlannerView
                    env={env}
                    profile={profile}
                    plan={routinePlan}
                    onPlanUpdated={setRoutinePlan}
                    onGoToProfile={() => setActiveSection('profile')}
                  />
                )}

                {activeSection === 'indoor' && (
                  <IndoorOptimizerView env={env} profile={profile} />
                )}

                {activeSection === 'mobility' && (
                  <MobilityAdvisorView env={env} profile={profile} />
                )}

                {activeSection === 'calculator' && (
                  <ImpactCalculatorView
                    inputs={impactInputs}
                    result={impactResult}
                    onChangeInputs={setImpactInputs}
                    onResultUpdated={setImpactResult}
                  />
                )}

                {activeSection === 'community' && (
                  <CommunityHubView
                    community={community}
                    activeLocation={profile.city}
                    profileId={profileId}
                    onRefreshCommunity={() => void refreshCommunity()}
                  />
                )}

                {activeSection === 'profile' && (
                  <ProfileSettingsView
                    profile={profile}
                    hasSavedProfile={hasSavedProfile}
                    onSaveProfile={handleSaveProfile}
                    onDeleteProfile={handleDeleteProfile}
                  />
                )}
              </Suspense>
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </div>
  );
}
