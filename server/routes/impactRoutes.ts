import { Router, type RequestHandler } from 'express';
import { calculateEnvironmentalImpact } from '../utils/impactCalculator.ts';

/**
 * Creates routes for deterministic household CO2 emission calculations.
 */
export function createImpactRouter(readLimiter: RequestHandler): Router {
  const router = Router();

  router.post('/impact/calculate', readLimiter, (req, res): void => {
    const result = calculateEnvironmentalImpact(req.body ?? {});
    res.json(result);
  });

  return router;
}
