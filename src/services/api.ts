import type {
  CommunityChallenge,
  CommunityReport,
  CommunitySummary,
  DailyRoutinePlan,
  EnvironmentalData,
  ImpactInputs,
  ImpactResult,
  LocationInfo,
  StructuredAIRecommendation,
  UserProfile,
} from '../types/airaware';

const PROFILE_ID_STORAGE_KEY = 'airaware_profile_id_v1';

/**
 * Builds standardized request headers with optional JSON Content-Type and X-Profile-Id.
 */
function buildHeaders(options: { profileId?: string; json?: boolean } = {}): Record<string, string> {
  const headers: Record<string, string> = {};
  if (options.json) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.profileId) {
    headers['X-Profile-Id'] = options.profileId;
  }
  return headers;
}

/**
 * Retrieves or generates an opaque, privacy-preserving household identifier in localStorage.
 */
export function getOrCreateProfileId(): string {
  try {
    const existing = localStorage.getItem(PROFILE_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const generated = `hh_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
    localStorage.setItem(PROFILE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'hh_session_fallback_01';
  }
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Unexpected response from server (${res.status}).`);
  }
  if (!res.ok) {
    const errObj = data as { error?: string };
    throw new Error(errObj?.error || `Request failed with status ${res.status}.`);
  }
  return data as T;
}

/**
 * Searches preset and Open-Meteo geocoded cities matching the query.
 */
export async function searchLocationsApi(query: string): Promise<LocationInfo[]> {
  const res = await fetch(`/api/locations/search?q=${encodeURIComponent(query)}`);
  const data = await parseJsonOrThrow<{ locations: LocationInfo[] }>(res);
  return data.locations;
}

/**
 * Fetches live or cached AQI, pollutant, and weather telemetry for a location.
 */
export async function fetchEnvironmentApi(location?: LocationInfo): Promise<EnvironmentalData> {
  const params = new URLSearchParams();
  if (location) {
    params.set('id', location.id);
    params.set('name', location.name);
    params.set('region', location.region);
    params.set('country', location.country);
    params.set('lat', String(location.latitude));
    params.set('lon', String(location.longitude));
  }
  const qs = params.toString();
  const res = await fetch(`/api/environment${qs ? `?${qs}` : ''}`);
  return parseJsonOrThrow<EnvironmentalData>(res);
}

/**
 * Loads the saved household profile or baseline defaults for the given profile ID.
 */
export async function fetchProfileApi(profileId: string): Promise<{ exists: boolean; profile: UserProfile }> {
  const res = await fetch('/api/profile', {
    headers: buildHeaders({ profileId }),
  });
  return parseJsonOrThrow<{ exists: boolean; profile: UserProfile }>(res);
}

/**
 * Saves updated household preferences to the server store.
 */
export async function saveProfileApi(
  profileId: string,
  payload: Partial<UserProfile>
): Promise<UserProfile> {
  const res = await fetch('/api/profile', {
    method: 'PUT',
    headers: buildHeaders({ profileId, json: true }),
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ profile: UserProfile }>(res);
  return data.profile;
}

/**
 * Deletes saved household preferences from the server store.
 */
export async function deleteProfileApi(profileId: string): Promise<boolean> {
  const res = await fetch('/api/profile', {
    method: 'DELETE',
    headers: buildHeaders({ profileId }),
  });
  const data = await parseJsonOrThrow<{ deleted: boolean }>(res);
  return data.deleted;
}

/**
 * Queries the server-side Gemini AI Clean Air Assistant for structured guidance.
 */
export async function askAssistantApi(params: {
  query: string;
  location: LocationInfo;
  profileId: string;
}): Promise<StructuredAIRecommendation> {
  const res = await fetch('/api/ai/assistant', {
    method: 'POST',
    headers: buildHeaders({ json: true }),
    body: JSON.stringify(params),
  });
  const data = await parseJsonOrThrow<{ recommendation: StructuredAIRecommendation }>(res);
  return data.recommendation;
}

/**
 * Computes an instant deterministic Morning, Afternoon, and Evening routine preview.
 */
export async function fetchRoutinePreviewApi(params: {
  location: LocationInfo;
  profile: UserProfile;
}): Promise<DailyRoutinePlan> {
  const res = await fetch('/api/ai/routine/preview', {
    method: 'POST',
    headers: buildHeaders({ json: true }),
    body: JSON.stringify(params),
  });
  const data = await parseJsonOrThrow<{ plan: DailyRoutinePlan }>(res);
  return data.plan;
}

/**
 * Generates a custom Gemini AI daily routine tailored to forecast and household schedule.
 */
export async function generateAIRoutineApi(params: {
  location: LocationInfo;
  profileId: string;
  profileOverride?: Partial<UserProfile>;
}): Promise<DailyRoutinePlan> {
  const res = await fetch('/api/ai/routine', {
    method: 'POST',
    headers: buildHeaders({ json: true }),
    body: JSON.stringify(params),
  });
  const data = await parseJsonOrThrow<{ plan: DailyRoutinePlan }>(res);
  return data.plan;
}

/**
 * Calculates monthly and yearly CO2 savings from household habit adjustments.
 */
export async function calculateImpactApi(inputs: ImpactInputs): Promise<ImpactResult> {
  const res = await fetch('/api/impact/calculate', {
    method: 'POST',
    headers: buildHeaders({ json: true }),
    body: JSON.stringify(inputs),
  });
  return parseJsonOrThrow<ImpactResult>(res);
}

/**
 * Fetches moderated community reports, breakdowns, and local clean-air challenges.
 */
export async function fetchCommunityApi(
  city?: string,
  profileId?: string
): Promise<CommunitySummary> {
  const qs = city ? `?city=${encodeURIComponent(city)}` : '';
  const res = await fetch(`/api/community${qs}`, {
    headers: buildHeaders({ profileId }),
  });
  return parseJsonOrThrow<CommunitySummary>(res);
}

/**
 * Submits a new moderated community observation report.
 */
export async function submitCommunityReportApi(payload: {
  authorAlias: string;
  city: string;
  neighborhood: string;
  category: string;
  severity: string;
  description: string;
}): Promise<CommunityReport> {
  const res = await fetch('/api/community/reports', {
    method: 'POST',
    headers: buildHeaders({ json: true }),
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ report: CommunityReport }>(res);
  return data.report;
}

/**
 * Confirms an existing community observation on behalf of the current profile.
 */
export async function verifyCommunityReportApi(
  id: string,
  profileId?: string
): Promise<CommunityReport> {
  const res = await fetch(`/api/community/reports/${encodeURIComponent(id)}/verify`, {
    method: 'POST',
    headers: buildHeaders({ profileId }),
  });
  const data = await parseJsonOrThrow<{ report: CommunityReport }>(res);
  return data.report;
}

/**
 * Joins a local clean-air community challenge on behalf of the current profile.
 */
export async function joinCommunityChallengeApi(
  id: string,
  profileId?: string
): Promise<CommunityChallenge> {
  const res = await fetch(`/api/community/challenges/${encodeURIComponent(id)}/join`, {
    method: 'POST',
    headers: buildHeaders({ profileId }),
  });
  const data = await parseJsonOrThrow<{ challenge: CommunityChallenge }>(res);
  return data.challenge;
}
