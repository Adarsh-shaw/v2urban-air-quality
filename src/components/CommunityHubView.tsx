import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  Hammer,
  Plus,
  Sparkles,
  ThumbsUp,
  TrafficCone,
  Users,
} from 'lucide-react';
import {
  joinCommunityChallengeApi,
  submitCommunityReportApi,
  verifyCommunityReportApi,
} from '../services/api';
import type {
  CommunitySummary,
  LocationInfo,
  ReportCategory,
} from '../types/airaware';
import { formatRelativeTimestamp } from '../utils/aqiUi';

interface CommunityHubViewProps {
  community: CommunitySummary | null;
  activeLocation: LocationInfo;
  profileId: string;
  onRefreshCommunity: () => void;
}

const CATEGORY_LABELS: Record<ReportCategory, string> = {
  smoke_burning: 'Waste / Biomass Burning',
  traffic_hotspot: 'Traffic Exhaust Hotspot',
  construction_dust: 'Construction Dust',
  clean_air_initiative: 'Clean-Air Initiative',
};

export function CommunityHubView({
  community,
  activeLocation,
  profileId,
  onRefreshCommunity,
}: CommunityHubViewProps) {
  const [filterCategory, setFilterCategory] = useState<'all' | ReportCategory>('all');
  const [cityOnly, setCityOnly] = useState(false);

  const [authorAlias, setAuthorAlias] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [category, setCategory] = useState<ReportCategory>('smoke_burning');
  const [severity, setSeverity] = useState<'low' | 'moderate' | 'high'>('moderate');
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);
  const [verifiedIds, setVerifiedIds] = useState<string[]>([]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setSubmitting(true);

    try {
      await submitCommunityReportApi({
        authorAlias: authorAlias.trim() || 'Local Resident',
        city: activeLocation.name,
        neighborhood: neighborhood.trim(),
        category,
        severity,
        description: description.trim(),
      });
      setDescription('');
      setNeighborhood('');
      setFormSuccess('Observation published to the neighborhood feed.');
      onRefreshCommunity();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (id: string, alreadyVerified?: boolean) => {
    if (alreadyVerified || verifiedIds.includes(id)) return;
    try {
      await verifyCommunityReportApi(id, profileId);
      setVerifiedIds((prev) => [...prev, id]);
      onRefreshCommunity();
    } catch {
      // Ignore duplicate/error silently
    }
  };

  const handleJoinChallenge = async (id: string, alreadyJoined?: boolean) => {
    if (alreadyJoined || joinedIds.includes(id)) return;
    try {
      await joinCommunityChallengeApi(id, profileId);
      setJoinedIds((prev) => [...prev, id]);
      onRefreshCommunity();
    } catch {
      // Ignore error
    }
  };

  const categoryIcon = (cat: ReportCategory) => {
    if (cat === 'smoke_burning') return Flame;
    if (cat === 'traffic_hotspot') return TrafficCone;
    if (cat === 'construction_dust') return Hammer;
    return Sparkles;
  };

  const reports = (community?.reports ?? []).filter((r) => {
    if (filterCategory !== 'all' && r.category !== filterCategory) return false;
    if (cityOnly && r.city.toLowerCase() !== activeLocation.name.toLowerCase()) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Header & Aggregated Impact */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-400">
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>Community Intelligence Hub</span>
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              Local Pollution Hotspots & Clean-Air Action
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Share smoke sightings, congested traffic zones, or community initiatives. Personal info and external links are automatically filtered.
            </p>
          </div>

          <div className="flex items-center gap-6 rounded-xl bg-slate-50 px-5 py-3 dark:bg-slate-800/70">
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Active Participants
              </p>
              <p className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                {community?.activeParticipants.toLocaleString() ?? '—'}
              </p>
            </div>
            <div className="h-8 w-px bg-slate-200 dark:bg-slate-700" />
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Observations Logged
              </p>
              <p className="font-mono-num text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {community?.totalReports ?? 0}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Report Form + Sustainability Challenges */}
        <div className="space-y-5 lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Report Local Observation ({activeLocation.name})
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Neighborhood / Crossing *
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="e.g., Salt Lake Sector V"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Display Alias (Optional)
                <input
                  type="text"
                  maxLength={36}
                  value={authorAlias}
                  onChange={(e) => setAuthorAlias(e.target.value)}
                  placeholder="e.g., Park Street Parent"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="smoke_burning">Waste / Biomass Burning</option>
                  <option value="traffic_hotspot">Traffic Exhaust Hotspot</option>
                  <option value="construction_dust">Construction Dust</option>
                  <option value="clean_air_initiative">Clean-Air Initiative</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Severity / Impact
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as 'low' | 'moderate' | 'high')}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="low">Low / Positive Initiative</option>
                  <option value="moderate">Moderate Notice</option>
                  <option value="high">High Smoke / Exposure</option>
                </select>
              </label>
            </div>

            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Observation Details *
              <textarea
                required
                minLength={10}
                maxLength={320}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe timing, visible smoke/dust, or neighborhood action (no phone numbers, emails, or links)."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>

            {formError && (
              <p role="alert" className="flex items-start gap-1.5 text-xs text-rose-700 dark:text-rose-400">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </p>
            )}

            {formSuccess && (
              <p role="status" aria-live="polite" className="flex items-start gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formSuccess}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Submit Community Report'}
            </button>
          </form>

          {/* Local Clean-Air Challenges */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Local Sustainability Challenges
            </h2>
            <div className="mt-3 space-y-3">
              {(community?.challenges ?? []).map((chal) => {
                const joined = Boolean(chal.joinedByUser) || joinedIds.includes(chal.id);
                return (
                  <div
                    key={chal.id}
                    className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {chal.title}
                      </h3>
                      <span className="font-mono-num text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        ~{chal.co2PotentialKgPerWeek} kg/wk
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {chal.description}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                        {chal.participants} neighbors joined · {chal.targetLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleJoinChallenge(chal.id, chal.joinedByUser)}
                        disabled={joined}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          joined
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {joined ? 'Joined' : 'Join Pledge'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Moderated Observations Feed */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Community Observations
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter observations by category"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value as 'all' | ReportCategory)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="all">All Categories</option>
                <option value="smoke_burning">Waste / Biomass Burning</option>
                <option value="traffic_hotspot">Traffic Hotspot</option>
                <option value="construction_dust">Construction Dust</option>
                <option value="clean_air_initiative">Clean-Air Initiative</option>
              </select>

              <button
                type="button"
                aria-pressed={cityOnly}
                onClick={() => setCityOnly((v) => !v)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  cityOnly
                    ? 'bg-sky-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {cityOnly ? `Showing ${activeLocation.name}` : 'All Cities'}
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {reports.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No observations match this filter yet. Be the first to share a local update.
              </p>
            ) : (
              reports.map((rep) => {
                const Icon = categoryIcon(rep.category);
                const verified = Boolean(rep.verifiedByUser) || verifiedIds.includes(rep.id);
                return (
                  <article
                    key={rep.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <Icon className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {rep.neighborhood}, {rep.city}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{CATEGORY_LABELS[rep.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{rep.severity}</span>
                      </div>
                      <span className="text-[11px] font-mono-num text-slate-400 whitespace-nowrap">
                        {formatRelativeTimestamp(rep.createdAt)}
                      </span>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      {rep.description}
                    </p>

                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>Shared by {rep.authorAlias}</span>
                      <button
                        type="button"
                        onClick={() => void handleVerify(rep.id, rep.verifiedByUser)}
                        disabled={verified}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                          verified
                            ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="font-mono-num">
                          {verified ? 'Confirmed' : 'Confirm'} ({rep.verifications})
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
