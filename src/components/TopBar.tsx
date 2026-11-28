import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  CloudSun,
  Compass,
  MapPin,
  Menu,
  Moon,
  Search,
  Sun,
  User,
} from 'lucide-react';
import { searchLocationsApi } from '../services/api';
import type { EnvironmentalData, LocationInfo, NavSection, UserProfile } from '../types/airaware';

interface TopBarProps {
  env: EnvironmentalData | null;
  profile: UserProfile;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSelectLocation: (loc: LocationInfo) => void;
  onOpenMenu: () => void;
  onNavigate: (section: NavSection) => void;
}

export function TopBar({
  env,
  profile,
  darkMode,
  onToggleDarkMode,
  onSelectLocation,
  onOpenMenu,
  onNavigate,
}: TopBarProps) {
  const [cityOpen, setCityOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationInfo[]>([]);
  const [searching, setSearching] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  const cityRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (cityRef.current && !cityRef.current.contains(e.target as Node)) {
        setCityOpen(false);
      }
      if (alertRef.current && !alertRef.current.contains(e.target as Node)) {
        setAlertsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!cityOpen) return;
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const list = await searchLocationsApi(query);
        if (!cancelled) setResults(list);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, cityOpen]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Browser geolocation unavailable.');
      return;
    }
    setGeoStatus('Locating...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoStatus(null);
        onSelectLocation({
          id: 'browser-gps',
          name: 'Current Area',
          region: `${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°`,
          country: 'Local Sensor Grid',
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
        });
        setCityOpen(false);
      },
      () => {
        setGeoStatus('Location permission denied; select a city below.');
      },
      { timeout: 6000 }
    );
  };

  const activeAlerts: Array<{ title: string; detail: string; target: NavSection }> = [];
  if (env) {
    if (env.aqi >= 151) {
      activeAlerts.push({
        title: `Elevated Pollution Alert (AQI ${env.aqi})`,
        detail: `Outdoor exercise is discouraged in ${env.location.name}. Wear an N95/FFP2 mask on commutes.`,
        target: 'planner',
      });
    } else if (env.aqi >= 101) {
      activeAlerts.push({
        title: `Sensitive Groups Caution (AQI ${env.aqi})`,
        detail: 'Keep windows closed during morning and evening traffic peaks.',
        target: 'indoor',
      });
    }
    if (env.pollutants.pm25 >= 35) {
      activeAlerts.push({
        title: `High Fine Particulates (PM2.5 ${env.pollutants.pm25} µg/m³)`,
        detail: 'Run kitchen exhaust while cooking and avoid dry sweeping.',
        target: 'indoor',
      });
    }
    if (env.source === 'fallback' || env.isStale) {
      activeAlerts.push({
        title: 'Offline Baseline Notice',
        detail: env.notice || 'Using seasonal baseline because live station feed was unreachable.',
        target: 'home',
      });
    }
  }

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const activeCity = env?.location ?? profile.city;

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
      {/* Zone 1: Mobile Menu + Location Picker */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative" ref={cityRef}>
          <button
            type="button"
            onClick={() => setCityOpen((v) => !v)}
            aria-expanded={cityOpen}
            className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <MapPin className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <span className="max-w-[170px] truncate sm:max-w-[240px]">
              {activeCity.name}
              {activeCity.region ? `, ${activeCity.region}` : ''}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          </button>

          {cityOpen && (
            <div className="absolute left-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search any city worldwide..."
                  aria-label="Search city"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <button
                type="button"
                onClick={handleUseCurrentLocation}
                className="mt-2 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/40"
              >
                <Compass className="h-3.5 w-3.5 shrink-0" />
                <span>Use my device coordinates</span>
              </button>
              {geoStatus && (
                <p className="px-3 py-1 text-xs text-slate-500 dark:text-slate-400">{geoStatus}</p>
              )}

              <div className="mt-2 max-h-56 space-y-1 overflow-y-auto clean-scroll border-t border-slate-100 pt-2 dark:border-slate-800">
                {searching ? (
                  <p className="px-3 py-2 text-xs text-slate-500">Searching cities...</p>
                ) : results.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-slate-500">No matching cities found.</p>
                ) : (
                  results.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        onSelectLocation(loc);
                        setCityOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                        {loc.name}
                      </span>
                      <span className="ml-2 text-xs text-slate-500 dark:text-slate-400 truncate">
                        {loc.region || loc.country}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Zone 2: Unboxed Weather & Data Provenance Metadata */}
      <div className="hidden items-center gap-2 text-xs text-slate-600 dark:text-slate-300 md:flex whitespace-nowrap">
        <CloudSun className="h-4 w-4 text-amber-500 shrink-0" aria-hidden="true" />
        <span>{formattedDate}</span>
        {env && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{env.weather.temperatureC}°C</span>
            <span aria-hidden="true">·</span>
            <span>{env.weather.conditionLabel}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                env.source === 'fallback'
                  ? 'font-medium text-amber-700 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
              }
            >
              {env.source === 'live'
                ? 'Live Station Grid'
                : env.source === 'cached'
                ? 'Cached (10m)'
                : 'Estimated Baseline'}
            </span>
          </>
        )}
      </div>

      {/* Zone 3: Theme Toggle, Actionable Alerts, Profile */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="relative" ref={alertRef}>
          <button
            type="button"
            onClick={() => setAlertsOpen((v) => !v)}
            aria-label={`Environmental alerts (${activeAlerts.length})`}
            aria-expanded={alertsOpen}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <Bell className="h-4 w-4" />
            {activeAlerts.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white font-mono-num">
                {activeAlerts.length}
              </span>
            )}
          </button>

          {alertsOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Hyperlocal Advisories
              </p>
              <div className="mt-2.5 space-y-2.5">
                {activeAlerts.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No active pollution advisories for {activeCity.name}.
                  </p>
                ) : (
                  activeAlerts.map((alert, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        onNavigate(alert.target);
                        setAlertsOpen(false);
                      }}
                      className="flex w-full items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-left transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {alert.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                          {alert.detail}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          aria-label="Open household profile and settings"
          className="flex h-10 items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 whitespace-nowrap"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-600 text-xs font-semibold text-white">
            <User className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="hidden max-w-[110px] truncate sm:inline">{profile.displayName}</span>
        </button>
      </div>
    </header>
  );
}
