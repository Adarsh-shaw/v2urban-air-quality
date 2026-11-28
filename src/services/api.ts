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

export async function searchLocationsApi(query: string): Promise<LocationInfo[]> {
  const res = await fetch(`/api/locations/search?q=${encodeURIComponent(query)}`);
  const data = await parseJsonOrThrow<{ locations: LocationInfo[] }>(res);
  return data.locations;
}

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

export async function fetchProfileApi(profileId: string): Promise<{ exists: boolean; profile: UserProfile }> {
  const res = await fetch('/api/profile', {
    headers: { 'X-Profile-Id': profileId },
  });
  return parseJsonOrThrow<{ exists: boolean; profile: UserProfile }>(res);
}

export async function saveProfileApi(
  profileId: string,
  payload: Partial<UserProfile>
): Promise<UserProfile> {
  const res = await fetch('/api/profile', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Profile-Id': profileId,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ profile: UserProfile }>(res);
  return data.profile;
}

export async function deleteProfileApi(profileId: string): Promise<boolean> {
  const res = await fetch('/api/profile', {
    method: 'DELETE',
    headers: { 'X-Profile-Id': profileId },
  });
  const data = await parseJsonOrThrow<{ deleted: boolean }>(res);
  return data.deleted;
}

export async function askAssistantApi(params: {
  query: string;
  location: LocationInfo;
  profileId: string;
}): Promise<StructuredAIRecommendation> {
  const res = await fetch('/api/ai/assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await parseJsonOrThrow<{ recommendation: StructuredAIRecommendation }>(res);
  return data.recommendation;
}

export async function fetchRoutinePreviewApi(params: {
  location: LocationInfo;
  profile: UserProfile;
}): Promise<DailyRoutinePlan> {
  const res = await fetch('/api/ai/routine/preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await parseJsonOrThrow<{ plan: DailyRoutinePlan }>(res);
  return data.plan;
}

export async function generateAIRoutineApi(params: {
  location: LocationInfo;
  profileId: string;
  profileOverride?: Partial<UserProfile>;
}): Promise<DailyRoutinePlan> {
  const res = await fetch('/api/ai/routine', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await parseJsonOrThrow<{ plan: DailyRoutinePlan }>(res);
  return data.plan;
}

export async function calculateImpactApi(inputs: ImpactInputs): Promise<ImpactResult> {
  const res = await fetch('/api/impact/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(inputs),
  });
  return parseJsonOrThrow<ImpactResult>(res);
}

export async function fetchCommunityApi(
  city?: string,
  profileId?: string
): Promise<CommunitySummary> {
  const qs = city ? `?city=${encodeURIComponent(city)}` : '';
  const headers: Record<string, string> = {};
  if (profileId) headers['X-Profile-Id'] = profileId;
  const res = await fetch(`/api/community${qs}`, { headers });
  return parseJsonOrThrow<CommunitySummary>(res);
}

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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ report: CommunityReport }>(res);
  return data.report;
}

export async function verifyCommunityReportApi(
  id: string,
  profileId?: string
): Promise<CommunityReport> {
  const headers: Record<string, string> = {};
  if (profileId) headers['X-Profile-Id'] = profileId;
  const res = await fetch(`/api/community/reports/${encodeURIComponent(id)}/verify`, {
    method: 'POST',
    headers,
  });
  const data = await parseJsonOrThrow<{ report: CommunityReport }>(res);
  return data.report;
}

export async function joinCommunityChallengeApi(
  id: string,
  profileId?: string
): Promise<CommunityChallenge> {
  const headers: Record<string, string> = {};
  if (profileId) headers['X-Profile-Id'] = profileId;
  const res = await fetch(`/api/community/challenges/${encodeURIComponent(id)}/join`, {
    method: 'POST',
    headers,
  });
  const data = await parseJsonOrThrow<{ challenge: CommunityChallenge }>(res);
  return data.challenge;
}
