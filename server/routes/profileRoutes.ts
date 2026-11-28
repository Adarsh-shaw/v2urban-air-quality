import { Router, type RequestHandler } from 'express';
import { isValidProfileId } from '../security.ts';
import {
  buildDefaultProfile,
  deleteProfile,
  getProfile,
  saveProfile,
} from '../services/storeService.ts';

/**
 * Creates CRUD routes for privacy-preserving household profiles (`X-Profile-Id`).
 */
export function createProfileRouter(
  readLimiter: RequestHandler,
  writeLimiter: RequestHandler
): Router {
  const router = Router();

  router.get('/profile', readLimiter, async (req, res): Promise<void> => {
    const profileId = req.headers['x-profile-id'];
    if (!isValidProfileId(profileId)) {
      res.status(400).json({ error: 'Missing or invalid X-Profile-Id header.' });
      return;
    }
    try {
      const existing = await getProfile(profileId);
      if (!existing) {
        res.json({ exists: false, profile: buildDefaultProfile(profileId) });
        return;
      }
      res.json({ exists: true, profile: existing });
    } catch {
      res.status(500).json({ error: 'Could not load household profile.' });
    }
  });

  router.put('/profile', writeLimiter, async (req, res): Promise<void> => {
    const profileId = req.headers['x-profile-id'];
    if (!isValidProfileId(profileId)) {
      res.status(400).json({ error: 'Missing or invalid X-Profile-Id header.' });
      return;
    }
    try {
      const saved = await saveProfile(profileId, req.body ?? {});
      res.json({ profile: saved });
    } catch {
      res.status(400).json({ error: 'Unable to save profile preferences.' });
    }
  });

  router.delete('/profile', writeLimiter, async (req, res): Promise<void> => {
    const profileId = req.headers['x-profile-id'];
    if (!isValidProfileId(profileId)) {
      res.status(400).json({ error: 'Missing or invalid X-Profile-Id header.' });
      return;
    }
    try {
      const deleted = await deleteProfile(profileId);
      res.json({ deleted });
    } catch {
      res.status(500).json({ error: 'Unable to delete profile preferences.' });
    }
  });

  return router;
}
