import { Router, type RequestHandler } from 'express';
import type { UserProfile } from '../../src/types/airaware.ts';
import { extractLocationFromPayload, isValidProfileId } from '../security.ts';
import { getEnvironmentalData, PRESET_LOCATIONS } from '../services/environmentalService.ts';
import {
  buildRuleBasedRoutinePreview,
  generateAssistantAdvice,
  generateDailyRoutineWithAI,
} from '../services/geminiService.ts';
import { buildDefaultProfile, getProfile } from '../services/storeService.ts';

/**
 * Creates server-side Gemini AI assistant and daily routine planning endpoints.
 */
export function createAiRouter(
  readLimiter: RequestHandler,
  aiLimiter: RequestHandler
): Router {
  const router = Router();

  router.post('/ai/assistant', aiLimiter, async (req, res): Promise<void> => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const query = body.query;
      if (typeof query !== 'string' || query.trim().length < 2) {
        res.status(400).json({ error: 'Please enter a clear question (at least 2 characters).' });
        return;
      }

      const targetLocation = extractLocationFromPayload(body.location, PRESET_LOCATIONS[0]);
      let profile: UserProfile = buildDefaultProfile('guest-profile-0001');
      if (isValidProfileId(body.profileId)) {
        const stored = await getProfile(body.profileId);
        if (stored) profile = stored;
      }

      const env = await getEnvironmentalData(targetLocation);
      const recommendation = await generateAssistantAdvice(query, env, profile);
      res.json({ recommendation, environmentalSnapshot: { aqi: env.aqi, source: env.source } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate AI recommendation.';
      const status =
        msg.includes('not configured') ? 503 : msg.includes('instruction-override') ? 400 : 502;
      res.status(status).json({ error: msg });
    }
  });

  router.post('/ai/routine/preview', readLimiter, async (req, res): Promise<void> => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const targetLocation = extractLocationFromPayload(body.location, PRESET_LOCATIONS[0]);
      const rawProfile = body.profile as Partial<UserProfile> | undefined;
      const safeProfile: UserProfile = rawProfile?.profileId
        ? (rawProfile as UserProfile)
        : buildDefaultProfile('guest-profile-0001');

      const env = await getEnvironmentalData(targetLocation);
      const plan = buildRuleBasedRoutinePreview(env, safeProfile);
      res.json({ plan });
    } catch {
      res.status(500).json({ error: 'Unable to compute daily routine preview.' });
    }
  });

  router.post('/ai/routine', aiLimiter, async (req, res): Promise<void> => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const targetLocation = extractLocationFromPayload(body.location, PRESET_LOCATIONS[0]);

      let profile: UserProfile = buildDefaultProfile('guest-profile-0001');
      if (isValidProfileId(body.profileId)) {
        const stored = await getProfile(body.profileId);
        if (stored) profile = stored;
      }
      if (body.profileOverride && typeof body.profileOverride === 'object') {
        profile = {
          ...profile,
          ...(body.profileOverride as Partial<UserProfile>),
          city: targetLocation,
        };
      }

      const env = await getEnvironmentalData(targetLocation);
      const plan = await generateDailyRoutineWithAI(env, profile);
      res.json({ plan });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate AI daily routine.';
      const status = msg.includes('not configured') ? 503 : 502;
      res.status(status).json({ error: msg });
    }
  });

  return router;
}
