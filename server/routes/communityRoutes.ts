import { Router, type RequestHandler } from 'express';
import { extractOptionalProfileId } from '../security.ts';
import {
  createCommunityReport,
  getCommunitySummary,
  joinCommunityChallenge,
  verifyCommunityReport,
} from '../services/storeService.ts';

/**
 * Creates routes for moderated community air-quality observations and local pledges.
 */
export function createCommunityRouter(
  readLimiter: RequestHandler,
  writeLimiter: RequestHandler
): Router {
  const router = Router();

  router.get('/community', readLimiter, async (req, res): Promise<void> => {
    try {
      const city = typeof req.query.city === 'string' ? req.query.city : undefined;
      const profileId = extractOptionalProfileId(req);
      const summary = await getCommunitySummary(city, profileId);
      res.json(summary);
    } catch {
      res.status(500).json({ error: 'Unable to load community reports.' });
    }
  });

  router.post('/community/reports', writeLimiter, async (req, res): Promise<void> => {
    try {
      const report = await createCommunityReport(req.body ?? {});
      res.status(201).json({ report });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid community observation.';
      res.status(400).json({ error: msg });
    }
  });

  router.post('/community/reports/:id/verify', writeLimiter, async (req, res): Promise<void> => {
    try {
      const profileId = extractOptionalProfileId(req);
      const reportId = typeof req.params.id === 'string' ? req.params.id : '';
      const report = await verifyCommunityReport(reportId, profileId);
      res.json({ report });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not verify report.';
      res.status(404).json({ error: msg });
    }
  });

  router.post('/community/challenges/:id/join', writeLimiter, async (req, res): Promise<void> => {
    try {
      const profileId = extractOptionalProfileId(req);
      const challengeId = typeof req.params.id === 'string' ? req.params.id : '';
      const challenge = await joinCommunityChallenge(challengeId, profileId);
      res.json({ challenge });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not join challenge.';
      res.status(404).json({ error: msg });
    }
  });

  return router;
}
