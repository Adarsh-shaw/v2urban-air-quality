export interface LocationInfo {
  id: string;
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}

export type AqiCategory =
  | 'Good'
  | 'Moderate'
  | 'Sensitive Groups'
  | 'Unhealthy'
  | 'Very Unhealthy'
  | 'Hazardous';

export interface AqiSeverity {
  category: AqiCategory;
  shortLabel: string;
  description: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface PollutantSnapshot {
  pm25: number;
  pm10: number;
  no2: number | null;
  so2: number | null;
  o3: number | null;
  co: number | null;
}

export interface HourlyPoint {
  time: string;
  label: string;
  aqi: number;
  pm25: number;
  pm10: number;
  temperature: number;
  humidity: number;
}

export interface DailyPoint {
  date: string;
  label: string;
  avgAqi: number;
  maxAqi: number;
  avgPm25: number;
}

export type DataSourceMode = 'live' | 'cached' | 'fallback';

export interface EnvironmentalData {
  location: LocationInfo;
  aqi: number;
  severity: AqiSeverity;
  pollutants: PollutantSnapshot;
  weather: {
    temperatureC: number;
    humidityPct: number;
    windKmh: number;
    conditionLabel: string;
  };
  hourlyTrend: HourlyPoint[];
  dailyTrend: DailyPoint[];
  source: DataSourceMode;
  provider: string;
  fetchedAt: string;
  isStale: boolean;
  notice?: string;
}

export type LifestyleType =
  | 'family_with_kids'
  | 'remote_worker'
  | 'daily_commuter'
  | 'senior_household'
  | 'student'
  | 'outdoor_fitness';

export type TransportType =
  | 'private_car'
  | 'public_transit'
  | 'two_wheeler'
  | 'walking_cycling'
  | 'ev_hybrid'
  | 'mixed';

export type ActivityPreference =
  | 'mostly_indoor'
  | 'balanced'
  | 'outdoor_morning'
  | 'outdoor_evening';

export interface UserProfile {
  profileId: string;
  displayName: string;
  city: LocationInfo;
  lifestyle: LifestyleType;
  primaryTransport: TransportType;
  activityPreference: ActivityPreference;
  householdPriorities: string[];
  healthSensitivities: string[];
  householdResources: {
    hasHepaPurifier: boolean;
    hasExhaustFan: boolean;
    budgetTier: 'low' | 'moderate' | 'flexible';
  };
  workSchoolSchedule: {
    morningDeparture: string;
    eveningReturn: string;
  };
  alertThresholdAqi: number;
  notificationsEnabled: boolean;
  updatedAt: string;
}

export interface AIRecommendedAction {
  action: string;
  whyItMatters: string;
  expectedBenefit: string;
  estimatedImpact: string;
  lowResourceAlternative: string;
}

export interface StructuredAIRecommendation {
  environmentalContext: string;
  identifiedProblem: string;
  recommendedActions: AIRecommendedAction[];
  confidenceAndLimitations: string;
  medicalDisclaimer: string;
  followUpSuggestions: string[];
  generatedAt: string;
  model: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  structured?: StructuredAIRecommendation;
  timestamp: string;
  error?: string;
}

export interface RoutineBlock {
  period: 'Morning' | 'Afternoon' | 'Evening';
  timeRange: string;
  title: string;
  actions: string[];
  exposureTip: string;
  lowEmissionAlternative: string;
  ventilationGuidance: string;
}

export interface DailyRoutinePlan {
  summary: string;
  bestOutdoorWindow: string;
  avoidWindow: string;
  blocks: RoutineBlock[];
  confidenceNote: string;
  source: 'gemini' | 'rule-based-fallback';
  generatedAt: string;
}

export interface ImpactInputs {
  commuteKmPerDay: number;
  carDaysSwitchedToTransit: number;
  shortTripsEliminatedPerWeek: number;
  efficientApplianceHoursPerDay: number;
  thermostatAdjustmentDegC: number;
  renewableOrLowCarbonMealsPerWeek: number;
}

export interface ImpactBreakdownItem {
  category: string;
  monthlyKgCo2: number;
  yearlyKgCo2: number;
  assumption: string;
}

export interface ImpactResult {
  monthlyCo2SavedKg: number;
  yearlyCo2SavedKg: number;
  baselineYearlyCo2Kg: number;
  newYearlyCo2Kg: number;
  percentReduction: number;
  equivalentTreesPlanted: number;
  breakdown: ImpactBreakdownItem[];
  methodologyNotes: string[];
  exposureVsEmissionsClarification: string;
}

export type ReportCategory =
  | 'smoke_burning'
  | 'traffic_hotspot'
  | 'construction_dust'
  | 'clean_air_initiative';

export interface CommunityReport {
  id: string;
  authorAlias: string;
  city: string;
  neighborhood: string;
  category: ReportCategory;
  severity: 'low' | 'moderate' | 'high';
  description: string;
  createdAt: string;
  verifications: number;
  verifiedByUser?: boolean;
}

export interface CommunityChallenge {
  id: string;
  title: string;
  description: string;
  participants: number;
  targetLabel: string;
  co2PotentialKgPerWeek: number;
  joinedByUser?: boolean;
}

export interface CommunitySummary {
  totalReports: number;
  activeParticipants: number;
  reports: CommunityReport[];
  challenges: CommunityChallenge[];
  cityBreakdown: Array<{ category: ReportCategory; count: number }>;
}

export type NavSection =
  | 'home'
  | 'overview'
  | 'assistant'
  | 'planner'
  | 'indoor'
  | 'mobility'
  | 'calculator'
  | 'community'
  | 'profile';
