import type {
  AqiSeverity,
  DailyPoint,
  EnvironmentalData,
  HourlyPoint,
  LocationInfo,
} from '../../src/types/airaware.ts';
import { isValidCoord, sanitizePlainText } from '../security.ts';

export const PRESET_LOCATIONS: LocationInfo[] = [
  {
    id: 'kolkata-in',
    name: 'Kolkata',
    region: 'West Bengal',
    country: 'India',
    latitude: 22.5726,
    longitude: 88.3639,
  },
  {
    id: 'delhi-in',
    name: 'New Delhi',
    region: 'Delhi NCR',
    country: 'India',
    latitude: 28.6139,
    longitude: 77.209,
  },
  {
    id: 'mumbai-in',
    name: 'Mumbai',
    region: 'Maharashtra',
    country: 'India',
    latitude: 19.076,
    longitude: 72.8777,
  },
  {
    id: 'bengaluru-in',
    name: 'Bengaluru',
    region: 'Karnataka',
    country: 'India',
    latitude: 12.9716,
    longitude: 77.5946,
  },
  {
    id: 'dhaka-bd',
    name: 'Dhaka',
    region: 'Dhaka Division',
    country: 'Bangladesh',
    latitude: 23.8103,
    longitude: 90.4125,
  },
  {
    id: 'lahore-pk',
    name: 'Lahore',
    region: 'Punjab',
    country: 'Pakistan',
    latitude: 31.5204,
    longitude: 74.3587,
  },
  {
    id: 'london-gb',
    name: 'London',
    region: 'England',
    country: 'United Kingdom',
    latitude: 51.5072,
    longitude: -0.1276,
  },
  {
    id: 'los-angeles-us',
    name: 'Los Angeles',
    region: 'California',
    country: 'United States',
    latitude: 34.0522,
    longitude: -118.2437,
  },
];

interface CacheEntry {
  data: EnvironmentalData;
  cachedAtMs: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const envCache = new Map<string, CacheEntry>();

/**
 * Classifies a numeric US EPA AQI score into 6 accessible severity bands.
 */
export function classifyAqi(aqi: number): AqiSeverity {
  if (aqi <= 50) {
    return {
      category: 'Good',
      shortLabel: 'Good',
      description: 'Air quality is satisfactory with minimal health risk for most residents.',
      level: 1,
    };
  }
  if (aqi <= 100) {
    return {
      category: 'Moderate',
      shortLabel: 'Moderate',
      description: 'Acceptable air quality; unusually sensitive individuals should monitor symptoms.',
      level: 2,
    };
  }
  if (aqi <= 150) {
    return {
      category: 'Sensitive Groups',
      shortLabel: 'Poor',
      description: 'Children, older adults, and people with respiratory conditions may experience irritation.',
      level: 3,
    };
  }
  if (aqi <= 200) {
    return {
      category: 'Unhealthy',
      shortLabel: 'Unhealthy',
      description: 'Everyone may begin to experience health effects; limit prolonged outdoor exertion.',
      level: 4,
    };
  }
  if (aqi <= 300) {
    return {
      category: 'Very Unhealthy',
      shortLabel: 'Very Poor',
      description: 'Health alert: significant risk for all groups. Move activities indoors and filter indoor air.',
      level: 5,
    };
  }
  return {
    category: 'Hazardous',
    shortLabel: 'Severe',
    description: 'Emergency conditions: avoid outdoor exposure, seal drafts, and run high-efficiency filtration.',
    level: 6,
  };
}

function weatherCodeToLabel(code: number | undefined): string {
  if (code === undefined || code === null) return 'Clear / Haze';
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code === 45 || code === 48) return 'Winter Fog / Mist';
  if (code >= 51 && code <= 67) return 'Light Rain / Drizzle';
  if (code >= 71 && code <= 77) return 'Snow / Sleet';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Hazy Urban Sky';
}

function formatHourLabel(isoTime: string): string {
  const parts = isoTime.split('T')[1];
  if (!parts) return isoTime;
  const hour = parseInt(parts.slice(0, 2), 10);
  if (Number.isNaN(hour)) return isoTime;
  if (hour === 0) return '12AM';
  if (hour < 12) return `${hour}AM`;
  if (hour === 12) return '12PM';
  return `${hour - 12}PM`;
}

/**
 * Searches preset urban hubs and Open-Meteo's geocoding endpoint for matching cities.
 */
export async function searchLocations(query: string): Promise<LocationInfo[]> {
  const cleaned = sanitizePlainText(query, 80);
  if (!cleaned) return PRESET_LOCATIONS;

  // Match presets first for instant snappy response on common cities
  const localMatches = PRESET_LOCATIONS.filter(
    (loc) =>
      loc.name.toLowerCase().includes(cleaned.toLowerCase()) ||
      loc.region.toLowerCase().includes(cleaned.toLowerCase()) ||
      loc.country.toLowerCase().includes(cleaned.toLowerCase())
  );

  if (cleaned.length < 2) {
    return localMatches.length > 0 ? localMatches : PRESET_LOCATIONS;
  }

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      cleaned
    )}&count=6&language=en&format=json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return localMatches;
    const json = (await res.json()) as {
      results?: Array<{
        id: number;
        name: string;
        admin1?: string;
        country?: string;
        latitude: number;
        longitude: number;
      }>;
    };
    if (!Array.isArray(json.results) || json.results.length === 0) {
      return localMatches;
    }

    const remoteLocations: LocationInfo[] = json.results.map((r) => ({
      id: `geo-${r.id}`,
      name: sanitizePlainText(r.name, 60),
      region: sanitizePlainText(r.admin1 || r.country || '', 60),
      country: sanitizePlainText(r.country || '', 60),
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
    }));

    return remoteLocations;
  } catch {
    return localMatches;
  }
}

/**
 * Fetches live Open-Meteo AQI and weather data with a 10-minute coordinate cache and explicit fallback labeling.
 */
export async function getEnvironmentalData(location: LocationInfo): Promise<EnvironmentalData> {
  if (!isValidCoord(location.latitude, location.longitude)) {
    throw new Error('Invalid geographic coordinates provided.');
  }
  const cacheKey = `${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}`;
  const cached = envCache.get(cacheKey);
  const nowMs = Date.now();

  if (cached && nowMs - cached.cachedAtMs < CACHE_TTL_MS) {
    return {
      ...cached.data,
      location,
      source: 'cached',
      isStale: false,
    };
  }

  try {
    const aqUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${location.latitude}&longitude=${location.longitude}` +
      `&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,ozone,carbon_monoxide` +
      `&hourly=us_aqi,pm2_5,pm10&past_days=2&forecast_days=3&timezone=auto`;

    const wxUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}` +
      `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
      `&hourly=temperature_2m,relative_humidity_2m&past_days=2&forecast_days=3&timezone=auto`;

    const [aqRes, wxRes] = await Promise.all([
      fetch(aqUrl, { signal: AbortSignal.timeout(7000) }),
      fetch(wxUrl, { signal: AbortSignal.timeout(7000) }),
    ]);

    if (!aqRes.ok || !wxRes.ok) {
      throw new Error(`Upstream status ${aqRes.status}/${wxRes.status}`);
    }

    const aqJson = (await aqRes.json()) as {
      current?: {
        time?: string;
        us_aqi?: number;
        pm2_5?: number;
        pm10?: number;
        nitrogen_dioxide?: number;
        sulphur_dioxide?: number;
        ozone?: number;
        carbon_monoxide?: number;
      };
      hourly?: {
        time?: string[];
        us_aqi?: Array<number | null>;
        pm2_5?: Array<number | null>;
        pm10?: Array<number | null>;
      };
    };

    const wxJson = (await wxRes.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        wind_speed_10m?: number;
        weather_code?: number;
      };
      hourly?: {
        time?: string[];
        temperature_2m?: Array<number | null>;
        relative_humidity_2m?: Array<number | null>;
      };
    };

    const currentAqi = Math.round(aqJson.current?.us_aqi ?? 85);
    const currentPm25 = round1(aqJson.current?.pm2_5 ?? 28);
    const currentPm10 = round1(aqJson.current?.pm10 ?? 54);

    const times = aqJson.hourly?.time ?? [];
    const hourlyAqi = aqJson.hourly?.us_aqi ?? [];
    const hourlyPm25 = aqJson.hourly?.pm2_5 ?? [];
    const hourlyPm10 = aqJson.hourly?.pm10 ?? [];
    const hourlyTemp = wxJson.hourly?.temperature_2m ?? [];
    const hourlyHum = wxJson.hourly?.relative_humidity_2m ?? [];

    // Locate closest index to current time for 24h recent + forecast slice
    const currentIso = aqJson.current?.time ?? new Date().toISOString().slice(0, 13);
    let currentIdx = times.findIndex((t) => t.slice(0, 13) === currentIso.slice(0, 13));
    if (currentIdx < 0) currentIdx = Math.min(48, Math.max(0, times.length - 24));

    const startIdx = Math.max(0, currentIdx - 12);
    const endIdx = Math.min(times.length, startIdx + 24);

    const hourlyTrend: HourlyPoint[] = [];
    for (let i = startIdx; i < endIdx; i++) {
      hourlyTrend.push({
        time: times[i] ?? '',
        label: formatHourLabel(times[i] ?? ''),
        aqi: Math.round(hourlyAqi[i] ?? currentAqi),
        pm25: round1(hourlyPm25[i] ?? currentPm25),
        pm10: round1(hourlyPm10[i] ?? currentPm10),
        temperature: round1(hourlyTemp[i] ?? wxJson.current?.temperature_2m ?? 20),
        humidity: Math.round(hourlyHum[i] ?? wxJson.current?.relative_humidity_2m ?? 65),
      });
    }

    // Aggregate daily trend
    const dailyMap = new Map<string, { aqis: number[]; pm25s: number[] }>();
    for (let i = 0; i < times.length; i++) {
      const dateStr = (times[i] ?? '').slice(0, 10);
      if (!dateStr) continue;
      const val = hourlyAqi[i];
      const p25 = hourlyPm25[i];
      if (typeof val === 'number') {
        const bucket = dailyMap.get(dateStr) ?? { aqis: [], pm25s: [] };
        bucket.aqis.push(val);
        if (typeof p25 === 'number') bucket.pm25s.push(p25);
        dailyMap.set(dateStr, bucket);
      }
    }

    const dailyTrend: DailyPoint[] = Array.from(dailyMap.entries()).map(([date, vals]) => {
      const avgAqi = Math.round(vals.aqis.reduce((a, b) => a + b, 0) / vals.aqis.length);
      const maxAqi = Math.round(Math.max(...vals.aqis));
      const avgPm25 =
        vals.pm25s.length > 0
          ? round1(vals.pm25s.reduce((a, b) => a + b, 0) / vals.pm25s.length)
          : currentPm25;
      const d = new Date(`${date}T12:00:00Z`);
      const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      return { date, label, avgAqi, maxAqi, avgPm25 };
    });

    const data: EnvironmentalData = {
      location,
      aqi: currentAqi,
      severity: classifyAqi(currentAqi),
      pollutants: {
        pm25: currentPm25,
        pm10: currentPm10,
        no2: aqJson.current?.nitrogen_dioxide != null ? round1(aqJson.current.nitrogen_dioxide) : null,
        so2: aqJson.current?.sulphur_dioxide != null ? round1(aqJson.current.sulphur_dioxide) : null,
        o3: aqJson.current?.ozone != null ? round1(aqJson.current.ozone) : null,
        co: aqJson.current?.carbon_monoxide != null ? round1(aqJson.current.carbon_monoxide) : null,
      },
      weather: {
        temperatureC: round1(wxJson.current?.temperature_2m ?? 18),
        humidityPct: Math.round(wxJson.current?.relative_humidity_2m ?? 70),
        windKmh: round1(wxJson.current?.wind_speed_10m ?? 7),
        conditionLabel: weatherCodeToLabel(wxJson.current?.weather_code),
      },
      hourlyTrend,
      dailyTrend,
      source: 'live',
      provider: 'Open-Meteo Air Quality & Weather',
      fetchedAt: new Date().toISOString(),
      isStale: false,
    };

    envCache.set(cacheKey, { data, cachedAtMs: nowMs });
    return data;
  } catch {
    // If stale cache exists, return it honestly marked as stale
    if (cached) {
      return {
        ...cached.data,
        location,
        source: 'cached',
        isStale: true,
        notice: 'Live station refresh timed out; showing most recent cached reading.',
      };
    }

    // Honest seasonal baseline fallback (explicitly tagged source: 'fallback')
    return buildFallbackReading(location);
  }
}

function buildFallbackReading(location: LocationInfo): EnvironmentalData {
  // Use deterministic city-aware winter baseline only when live upstream is unreachable
  const isSouthAsiaWinter =
    location.latitude > 18 && location.latitude < 35 && location.longitude > 68 && location.longitude < 95;
  const baseAqi = isSouthAsiaWinter ? 162 : 74;
  const basePm25 = isSouthAsiaWinter ? 76.4 : 22.8;
  const basePm10 = isSouthAsiaWinter ? 132.0 : 41.5;

  const now = new Date();
  const hourlyTrend: HourlyPoint[] = Array.from({ length: 12 }, (_, idx) => {
    const hourOffset = idx * 2 - 10;
    const t = new Date(now.getTime() + hourOffset * 3600 * 1000);
    const wave = Math.round(Math.sin((idx / 12) * Math.PI * 2) * 22);
    const aqi = Math.max(25, baseAqi + wave);
    const label = t.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true }).replace(' ', '');
    return {
      time: t.toISOString(),
      label,
      aqi,
      pm25: round1(basePm25 + wave * 0.45),
      pm10: round1(basePm10 + wave * 0.7),
      temperature: isSouthAsiaWinter ? 17 : 14,
      humidity: isSouthAsiaWinter ? 76 : 64,
    };
  });

  const dailyTrend: DailyPoint[] = Array.from({ length: 5 }, (_, idx) => {
    const d = new Date(now.getTime() + (idx - 2) * 86400 * 1000);
    const delta = (idx % 3 - 1) * 14;
    return {
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      avgAqi: baseAqi + delta,
      maxAqi: baseAqi + delta + 24,
      avgPm25: round1(basePm25 + delta * 0.4),
    };
  });

  return {
    location,
    aqi: baseAqi,
    severity: classifyAqi(baseAqi),
    pollutants: {
      pm25: basePm25,
      pm10: basePm10,
      no2: isSouthAsiaWinter ? 48.2 : 24.1,
      so2: isSouthAsiaWinter ? 14.5 : 6.2,
      o3: 38.0,
      co: isSouthAsiaWinter ? 890 : 340,
    },
    weather: {
      temperatureC: isSouthAsiaWinter ? 17.5 : 14.0,
      humidityPct: isSouthAsiaWinter ? 76 : 65,
      windKmh: 6.4,
      conditionLabel: isSouthAsiaWinter ? 'Winter Haze (Estimated)' : 'Partly Cloudy (Estimated)',
    },
    hourlyTrend,
    dailyTrend,
    source: 'fallback',
    provider: 'Seasonal Baseline Estimate (Offline Fallback)',
    fetchedAt: now.toISOString(),
    isStale: true,
    notice:
      'Live AQI feed is temporarily unreachable. Displaying a clearly marked seasonal baseline estimate—do not treat this as a live sensor reading.',
  };
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}
