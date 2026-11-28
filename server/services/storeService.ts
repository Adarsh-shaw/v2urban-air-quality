import fs from 'fs/promises';
import path from 'path';
import type {
  CommunityChallenge,
  CommunityReport,
  CommunitySummary,
  ReportCategory,
  UserProfile,
} from '../../src/types/airaware.ts';
import {
  containsDisallowedPiiOrLinks,
  moderateCommunityText,
  sanitizePlainText,
} from '../security.ts';
import { PRESET_LOCATIONS } from './environmentalService.ts';

interface StoreSchema {
  profiles: Record<string, UserProfile>;
  reports: CommunityReport[];
  challenges: CommunityChallenge[];
  reportVerifiers: Record<string, string[]>;
  challengeParticipants: Record<string, string[]>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'airaware-store.json');

const SEED_REPORTS: CommunityReport[] = [
  {
    id: 'rep-kol-1',
    authorAlias: 'Salt Lake Resident',
    city: 'Kolkata',
    neighborhood: 'Salt Lake Sector V',
    category: 'traffic_hotspot',
    severity: 'high',
    description: 'Heavy diesel bus idling near Karunamoyee crossing between 8:30 AM and 10:00 AM causing visible haze.',
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    verifications: 18,
  },
  {
    id: 'rep-kol-2',
    authorAlias: 'Ballygunge Parent',
    city: 'Kolkata',
    neighborhood: 'Ballygunge Phari',
    category: 'smoke_burning',
    severity: 'high',
    description: 'Dry leaf and roadside waste burning noticed around 6:45 AM; closed school-facing classroom windows.',
    createdAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
    verifications: 24,
  },
  {
    id: 'rep-kol-3',
    authorAlias: 'New Town Green Guild',
    city: 'Kolkata',
    neighborhood: 'New Town Action Area I',
    category: 'clean_air_initiative',
    severity: 'low',
    description: 'Neighborhood carpool group started for 14 office commuters heading toward Park Street metro corridor.',
    createdAt: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
    verifications: 31,
  },
  {
    id: 'rep-del-1',
    authorAlias: 'Dwarka Civic Watch',
    city: 'New Delhi',
    neighborhood: 'Dwarka Sector 10',
    category: 'construction_dust',
    severity: 'moderate',
    description: 'Unenclosed road resurfacing raising coarse PM10 dust plumes along main metro feeder road.',
    createdAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    verifications: 15,
  },
];

const SEED_CHALLENGES: CommunityChallenge[] = [
  {
    id: 'chal-transit-3',
    title: '3-Day Public Transit Week',
    description: 'Swap at least 3 private vehicle or cab commutes this week for metro, rail, or electric bus routes.',
    participants: 428,
    targetLabel: '3 transit commutes / week',
    co2PotentialKgPerWeek: 7.4,
  },
  {
    id: 'chal-zero-burn',
    title: 'Zero Backyard & Leaf Burning Pledge',
    description: 'Compost or bag dry winter leaves for municipal pickup instead of burning; log local smoke spots responsibly.',
    participants: 312,
    targetLabel: 'Zero open burning',
    co2PotentialKgPerWeek: 5.2,
  },
  {
    id: 'chal-errand-chain',
    title: 'One-Trip Errand Chaining',
    description: 'Combine school drop-offs, groceries, and pharmacy runs into a single consolidated trip to cut cold-start exhaust.',
    participants: 519,
    targetLabel: 'Combine 3+ weekly trips',
    co2PotentialKgPerWeek: 3.1,
  },
];

let writeChain: Promise<void> = Promise.resolve();

async function ensureStoreFile(): Promise<StoreSchema> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoreSchema;
    return {
      profiles: parsed.profiles ?? {},
      reports: Array.isArray(parsed.reports) ? parsed.reports : SEED_REPORTS,
      challenges: Array.isArray(parsed.challenges) ? parsed.challenges : SEED_CHALLENGES,
      reportVerifiers: parsed.reportVerifiers ?? {},
      challengeParticipants: parsed.challengeParticipants ?? {},
    };
  } catch {
    const initial: StoreSchema = {
      profiles: {},
      reports: SEED_REPORTS,
      challenges: SEED_CHALLENGES,
      reportVerifiers: {},
      challengeParticipants: {},
    };
    await writeAtomic(initial);
    return initial;
  }
}

async function writeAtomic(data: StoreSchema): Promise<void> {
  const tmpPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, STORE_PATH);
}

function enqueueMutation<T>(fn: (store: StoreSchema) => Promise<T> | T): Promise<T> {
  const next = writeChain.then(async () => {
    const store = await ensureStoreFile();
    const result = await fn(store);
    await writeAtomic(store);
    return result;
  });
  writeChain = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function buildDefaultProfile(profileId: string): UserProfile {
  return {
    profileId,
    displayName: 'Household Profile',
    city: PRESET_LOCATIONS[0],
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
}

export async function getProfile(profileId: string): Promise<UserProfile | null> {
  const store = await ensureStoreFile();
  return store.profiles[profileId] ?? null;
}

export async function saveProfile(profileId: string, payload: Partial<UserProfile>): Promise<UserProfile> {
  return enqueueMutation((store) => {
    const existing = store.profiles[profileId] ?? buildDefaultProfile(profileId);
    const cityCandidate = payload.city;
    const validCity =
      cityCandidate &&
      typeof cityCandidate.name === 'string' &&
      typeof cityCandidate.latitude === 'number' &&
      typeof cityCandidate.longitude === 'number'
        ? {
            id: sanitizePlainText(cityCandidate.id || 'custom-loc', 40),
            name: sanitizePlainText(cityCandidate.name, 60),
            region: sanitizePlainText(cityCandidate.region || '', 60),
            country: sanitizePlainText(cityCandidate.country || '', 60),
            latitude: Math.min(90, Math.max(-90, cityCandidate.latitude)),
            longitude: Math.min(180, Math.max(-180, cityCandidate.longitude)),
          }
        : existing.city;

    const validLifestyles = [
      'family_with_kids',
      'remote_worker',
      'daily_commuter',
      'senior_household',
      'student',
      'outdoor_fitness',
    ] as const;
    const validTransports = [
      'private_car',
      'public_transit',
      'two_wheeler',
      'walking_cycling',
      'ev_hybrid',
      'mixed',
    ] as const;
    const validActivities = [
      'mostly_indoor',
      'balanced',
      'outdoor_morning',
      'outdoor_evening',
    ] as const;

    const updated: UserProfile = {
      profileId,
      displayName: sanitizePlainText(payload.displayName || existing.displayName, 40) || 'Household Profile',
      city: validCity,
      lifestyle: validLifestyles.includes(payload.lifestyle as never)
        ? (payload.lifestyle as UserProfile['lifestyle'])
        : existing.lifestyle,
      primaryTransport: validTransports.includes(payload.primaryTransport as never)
        ? (payload.primaryTransport as UserProfile['primaryTransport'])
        : existing.primaryTransport,
      activityPreference: validActivities.includes(payload.activityPreference as never)
        ? (payload.activityPreference as UserProfile['activityPreference'])
        : existing.activityPreference,
      householdPriorities: Array.isArray(payload.householdPriorities)
        ? payload.householdPriorities.slice(0, 6).map((p) => sanitizePlainText(p, 40)).filter(Boolean)
        : existing.householdPriorities,
      healthSensitivities: Array.isArray(payload.healthSensitivities)
        ? payload.healthSensitivities.slice(0, 6).map((s) => sanitizePlainText(s, 40)).filter(Boolean)
        : existing.healthSensitivities,
      householdResources: {
        hasHepaPurifier:
          typeof payload.householdResources?.hasHepaPurifier === 'boolean'
            ? payload.householdResources.hasHepaPurifier
            : existing.householdResources.hasHepaPurifier,
        hasExhaustFan:
          typeof payload.householdResources?.hasExhaustFan === 'boolean'
            ? payload.householdResources.hasExhaustFan
            : existing.householdResources.hasExhaustFan,
        budgetTier:
          payload.householdResources?.budgetTier === 'low' ||
          payload.householdResources?.budgetTier === 'flexible' ||
          payload.householdResources?.budgetTier === 'moderate'
            ? payload.householdResources.budgetTier
            : existing.householdResources.budgetTier,
      },
      workSchoolSchedule: {
        morningDeparture: sanitizePlainText(
          payload.workSchoolSchedule?.morningDeparture || existing.workSchoolSchedule.morningDeparture,
          10
        ),
        eveningReturn: sanitizePlainText(
          payload.workSchoolSchedule?.eveningReturn || existing.workSchoolSchedule.eveningReturn,
          10
        ),
      },
      alertThresholdAqi:
        typeof payload.alertThresholdAqi === 'number' && Number.isFinite(payload.alertThresholdAqi)
          ? Math.min(300, Math.max(50, Math.round(payload.alertThresholdAqi)))
          : existing.alertThresholdAqi ?? 150,
      notificationsEnabled:
        typeof payload.notificationsEnabled === 'boolean'
          ? payload.notificationsEnabled
          : existing.notificationsEnabled ?? false,
      updatedAt: new Date().toISOString(),
    };

    store.profiles[profileId] = updated;
    return updated;
  });
}

export async function deleteProfile(profileId: string): Promise<boolean> {
  return enqueueMutation((store) => {
    if (store.profiles[profileId]) {
      delete store.profiles[profileId];
      return true;
    }
    return false;
  });
}

export async function getCommunitySummary(
  cityFilter?: string,
  profileId?: string
): Promise<CommunitySummary> {
  const store = await ensureStoreFile();
  const normalizedCity = cityFilter ? sanitizePlainText(cityFilter, 60).toLowerCase() : '';

  const filteredReports = normalizedCity
    ? store.reports.filter((r) => r.city.toLowerCase().includes(normalizedCity))
    : store.reports;

  const categories: ReportCategory[] = [
    'smoke_burning',
    'traffic_hotspot',
    'construction_dust',
    'clean_air_initiative',
  ];

  const cityBreakdown = categories.map((category) => ({
    category,
    count: filteredReports.filter((r) => r.category === category).length,
  }));

  const activeParticipants = store.challenges.reduce((acc, c) => acc + c.participants, 0);

  return {
    totalReports: filteredReports.length,
    activeParticipants,
    reports: filteredReports.slice(0, 40).map((r) => ({
      ...r,
      verifiedByUser: profileId
        ? (store.reportVerifiers[r.id] ?? []).includes(profileId)
        : false,
    })),
    challenges: store.challenges.map((c) => ({
      ...c,
      joinedByUser: profileId
        ? (store.challengeParticipants[c.id] ?? []).includes(profileId)
        : false,
    })),
    cityBreakdown,
  };
}

/**
 * Creates and persists a moderated neighborhood pollution or clean-air initiative report.
 */
export async function createCommunityReport(input: {
  authorAlias?: string;
  city?: string;
  neighborhood?: string;
  category?: string;
  severity?: string;
  description?: string;
}): Promise<CommunityReport> {
  const description = sanitizePlainText(input.description, 320);
  const moderation = moderateCommunityText(description);
  if (!moderation.ok) {
    throw new Error(moderation.reason);
  }

  const city = sanitizePlainText(input.city, 60);
  const neighborhood = sanitizePlainText(input.neighborhood, 80);
  if (city.length < 2 || neighborhood.length < 2) {
    throw new Error('Please specify both city and neighborhood or landmark.');
  }

  const authorAlias = sanitizePlainText(input.authorAlias, 36) || 'Community Member';
  for (const field of [authorAlias, city, neighborhood]) {
    const fieldCheck = containsDisallowedPiiOrLinks(field);
    if (!fieldCheck.ok) {
      throw new Error(fieldCheck.reason);
    }
  }
  const validCategories: ReportCategory[] = [
    'smoke_burning',
    'traffic_hotspot',
    'construction_dust',
    'clean_air_initiative',
  ];
  const category = validCategories.includes(input.category as ReportCategory)
    ? (input.category as ReportCategory)
    : 'smoke_burning';

  const severity =
    input.severity === 'low' || input.severity === 'high' ? input.severity : 'moderate';

  return enqueueMutation((store) => {
    const newReport: CommunityReport = {
      id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorAlias,
      city,
      neighborhood,
      category,
      severity,
      description,
      createdAt: new Date().toISOString(),
      verifications: 1,
    };
    store.reports.unshift(newReport);
    // Bound total stored reports cleanly
    if (store.reports.length > 200) {
      store.reports = store.reports.slice(0, 200);
    }
    return newReport;
  });
}

export async function verifyCommunityReport(
  reportId: string,
  profileId?: string
): Promise<CommunityReport> {
  const cleanedId = sanitizePlainText(reportId, 48);
  return enqueueMutation((store) => {
    const target = store.reports.find((r) => r.id === cleanedId);
    if (!target) {
      throw new Error('Community observation not found.');
    }
    const verifiers = store.reportVerifiers[cleanedId] ?? [];
    if (profileId && verifiers.includes(profileId)) {
      return { ...target, verifiedByUser: true };
    }
    if (profileId) {
      verifiers.push(profileId);
      store.reportVerifiers[cleanedId] = verifiers;
    }
    target.verifications += 1;
    return { ...target, verifiedByUser: Boolean(profileId) };
  });
}

export async function joinCommunityChallenge(
  challengeId: string,
  profileId?: string
): Promise<CommunityChallenge> {
  const cleanedId = sanitizePlainText(challengeId, 48);
  return enqueueMutation((store) => {
    const target = store.challenges.find((c) => c.id === cleanedId);
    if (!target) {
      throw new Error('Challenge not found.');
    }
    const joinedList = store.challengeParticipants[cleanedId] ?? [];
    if (profileId && joinedList.includes(profileId)) {
      return { ...target, joinedByUser: true };
    }
    if (profileId) {
      joinedList.push(profileId);
      store.challengeParticipants[cleanedId] = joinedList;
    }
    target.participants += 1;
    return { ...target, joinedByUser: Boolean(profileId) };
  });
}
