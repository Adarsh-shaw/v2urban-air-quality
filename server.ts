import 'dotenv/config';
import express, { type Express } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import type { LocationInfo, UserProfile } from './src/types/airaware.ts';
import {
  corsMiddleware,
  createRateLimiter,
  isValidCoord,
  isValidProfileId,
  sanitizePlainText,
  securityHeadersMiddleware,
} from './server/security.ts';
import {
  getEnvironmentalData,
  PRESET_LOCATIONS,
  searchLocations,
} from './server/services/environmentalService.ts';
import {
  buildRuleBasedRoutinePreview,
  generateAssistantAdvice,
  generateDailyRoutineWithAI,
} from './server/services/geminiService.ts';
import {
  buildDefaultProfile,
  createCommunityReport,
  deleteProfile,
  getCommunitySummary,
  getProfile,
  joinCommunityChallenge,
  saveProfile,
  verifyCommunityReport,
} from './server/services/storeService.ts';
import { calculateEnvironmentalImpact } from './server/utils/impactCalculator.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.use(securityHeadersMiddleware);
  app.use(corsMiddleware);
  app.use(express.json({ limit: '64kb' }));

  const readLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 90,
    keyPrefix: 'read',
  });

  const aiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 15,
    keyPrefix: 'ai',
  });

  const writeLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 25,
    keyPrefix: 'write',
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/locations/search', readLimiter, async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const locations = await searchLocations(q);
      res.setHeader('Cache-Control', 'public, max-age=120');
      res.json({ locations });
    } catch {
      res.status(500).json({ error: 'Unable to search locations right now.' });
    }
  });

  app.get('/api/environment', readLimiter, async (req, res) => {
    try {
      const latParam = req.query.lat !== undefined ? Number(req.query.lat) : NaN;
      const lonParam = req.query.lon !== undefined ? Number(req.query.lon) : NaN;

      let location: LocationInfo = PRESET_LOCATIONS[0];
      if (!Number.isNaN(latParam) && !Number.isNaN(lonParam)) {
        if (!isValidCoord(latParam, lonParam)) {
          return res.status(400).json({ error: 'Invalid geographic coordinates provided.' });
        }
        location = {
          id: sanitizePlainText(req.query.id, 40) || 'selected-city',
          name: sanitizePlainText(req.query.name, 60) || 'Selected City',
          region: sanitizePlainText(req.query.region, 60) || '',
          country: sanitizePlainText(req.query.country, 60) || '',
          latitude: latParam,
          longitude: lonParam,
        };
      }

      const data = await getEnvironmentalData(location);
      res.setHeader('Cache-Control', 'private, max-age=60');
      res.json(data);
    } catch {
      res.status(500).json({ error: 'Failed to retrieve air quality telemetry.' });
    }
  });

  app.get('/api/profile', readLimiter, async (req, res) => {
    const profileId = req.headers['x-profile-id'];
    if (!isValidProfileId(profileId)) {
      return res.status(400).json({ error: 'Missing or invalid X-Profile-Id header.' });
    }
    try {
      const existing = await getProfile(profileId);
      if (!existing) {
        return res.json({ exists: false, profile: buildDefaultProfile(profileId) });
      }
      res.json({ exists: true, profile: existing });
    } catch {
      res.status(500).json({ error: 'Could not load household profile.' });
    }
  });

  app.put('/api/profile', writeLimiter, async (req, res) => {
    const profileId = req.headers['x-profile-id'];
    if (!isValidProfileId(profileId)) {
      return res.status(400).json({ error: 'Missing or invalid X-Profile-Id header.' });
    }
    try {
      const saved = await saveProfile(profileId, req.body ?? {});
      res.json({ profile: saved });
    } catch {
      res.status(400).json({ error: 'Unable to save profile preferences.' });
    }
  });

  app.delete('/api/profile', writeLimiter, async (req, res) => {
    const profileId = req.headers['x-profile-id'];
    if (!isValidProfileId(profileId)) {
      return res.status(400).json({ error: 'Missing or invalid X-Profile-Id header.' });
    }
    try {
      const deleted = await deleteProfile(profileId);
      res.json({ deleted });
    } catch {
      res.status(500).json({ error: 'Unable to delete profile preferences.' });
    }
  });

  app.post('/api/ai/assistant', aiLimiter, async (req, res) => {
    try {
      const { query, location, profileId } = req.body ?? {};
      if (typeof query !== 'string' || query.trim().length < 2) {
        return res.status(400).json({ error: 'Please enter a clear question (at least 2 characters).' });
      }

      const targetLocation: LocationInfo =
        location && isValidCoord(location.latitude, location.longitude)
          ? {
              id: sanitizePlainText(location.id, 40) || 'custom',
              name: sanitizePlainText(location.name, 60) || 'Selected City',
              region: sanitizePlainText(location.region, 60) || '',
              country: sanitizePlainText(location.country, 60) || '',
              latitude: location.latitude,
              longitude: location.longitude,
            }
          : PRESET_LOCATIONS[0];

      let profile: UserProfile = buildDefaultProfile('guest-profile-0001');
      if (isValidProfileId(profileId)) {
        const stored = await getProfile(profileId);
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

  app.post('/api/ai/routine/preview', readLimiter, async (req, res) => {
    try {
      const { location, profile } = req.body ?? {};
      const targetLocation: LocationInfo =
        location && isValidCoord(location.latitude, location.longitude)
          ? location
          : PRESET_LOCATIONS[0];
      const safeProfile: UserProfile = profile?.profileId
        ? profile
        : buildDefaultProfile('guest-profile-0001');

      const env = await getEnvironmentalData(targetLocation);
      const plan = buildRuleBasedRoutinePreview(env, safeProfile);
      res.json({ plan });
    } catch {
      res.status(500).json({ error: 'Unable to compute daily routine preview.' });
    }
  });

  app.post('/api/ai/routine', aiLimiter, async (req, res) => {
    try {
      const { location, profileId, profileOverride } = req.body ?? {};
      const targetLocation: LocationInfo =
        location && isValidCoord(location.latitude, location.longitude)
          ? {
              id: sanitizePlainText(location.id, 40) || 'custom',
              name: sanitizePlainText(location.name, 60) || 'Selected City',
              region: sanitizePlainText(location.region, 60) || '',
              country: sanitizePlainText(location.country, 60) || '',
              latitude: location.latitude,
              longitude: location.longitude,
            }
          : PRESET_LOCATIONS[0];

      let profile: UserProfile = buildDefaultProfile('guest-profile-0001');
      if (isValidProfileId(profileId)) {
        const stored = await getProfile(profileId);
        if (stored) profile = stored;
      }
      if (profileOverride && typeof profileOverride === 'object') {
        profile = { ...profile, ...profileOverride, city: targetLocation };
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

  app.post('/api/impact/calculate', readLimiter, (req, res) => {
    const result = calculateEnvironmentalImpact(req.body ?? {});
    res.json(result);
  });

  app.get('/api/community', readLimiter, async (req, res) => {
    try {
      const city = typeof req.query.city === 'string' ? req.query.city : undefined;
      const rawProfileId = req.headers['x-profile-id'];
      const profileId = isValidProfileId(rawProfileId) ? rawProfileId : undefined;
      const summary = await getCommunitySummary(city, profileId);
      res.json(summary);
    } catch {
      res.status(500).json({ error: 'Unable to load community reports.' });
    }
  });

  app.post('/api/community/reports', writeLimiter, async (req, res) => {
    try {
      const report = await createCommunityReport(req.body ?? {});
      res.status(201).json({ report });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid community observation.';
      res.status(400).json({ error: msg });
    }
  });

  app.post('/api/community/reports/:id/verify', writeLimiter, async (req, res) => {
    try {
      const rawProfileId = req.headers['x-profile-id'];
      const profileId = isValidProfileId(rawProfileId) ? rawProfileId : undefined;
      const report = await verifyCommunityReport(req.params.id, profileId);
      res.json({ report });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not verify report.';
      res.status(404).json({ error: msg });
    }
  });

  app.post('/api/community/challenges/:id/join', writeLimiter, async (req, res) => {
    try {
      const rawProfileId = req.headers['x-profile-id'];
      const profileId = isValidProfileId(rawProfileId) ? rawProfileId : undefined;
      const challenge = await joinCommunityChallenge(req.params.id, profileId);
      res.json({ challenge });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not join challenge.';
      res.status(404).json({ error: msg });
    }
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AirAware AI server running on http://0.0.0.0:${port}`);
  });
}

if (process.env.NODE_ENV !== 'test') {
  startServer();
}
