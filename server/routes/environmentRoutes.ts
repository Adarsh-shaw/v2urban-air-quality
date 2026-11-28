import { Router, type RequestHandler } from 'express';
import type { LocationInfo } from '../../src/types/airaware.ts';
import { isValidCoord, sanitizePlainText } from '../security.ts';
import {
  getEnvironmentalData,
  PRESET_LOCATIONS,
  searchLocations,
} from '../services/environmentalService.ts';

/**
 * Creates routes for city geocoding and Open-Meteo environmental telemetry.
 */
export function createEnvironmentRouter(readLimiter: RequestHandler): Router {
  const router = Router();

  router.get('/locations/search', readLimiter, async (req, res): Promise<void> => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const locations = await searchLocations(q);
      res.setHeader('Cache-Control', 'public, max-age=120');
      res.json({ locations });
    } catch {
      res.status(500).json({ error: 'Unable to search locations right now.' });
    }
  });

  router.get('/environment', readLimiter, async (req, res): Promise<void> => {
    try {
      const latParam = req.query.lat !== undefined ? Number(req.query.lat) : NaN;
      const lonParam = req.query.lon !== undefined ? Number(req.query.lon) : NaN;

      let location: LocationInfo = PRESET_LOCATIONS[0];
      if (!Number.isNaN(latParam) && !Number.isNaN(lonParam)) {
        if (!isValidCoord(latParam, lonParam)) {
          res.status(400).json({ error: 'Invalid geographic coordinates provided.' });
          return;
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

  return router;
}
