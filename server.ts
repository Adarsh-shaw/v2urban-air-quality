import 'dotenv/config';
import express, { type Express } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createAiRouter } from './server/routes/aiRoutes.ts';
import { createCommunityRouter } from './server/routes/communityRoutes.ts';
import { createEnvironmentRouter } from './server/routes/environmentRoutes.ts';
import { createImpactRouter } from './server/routes/impactRoutes.ts';
import { createProfileRouter } from './server/routes/profileRoutes.ts';
import {
  corsMiddleware,
  createRateLimiter,
  globalErrorHandler,
  jsonErrorHandler,
  securityHeadersMiddleware,
} from './server/security.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Builds and configures the Express application with modular API routers, rate limiting, and error handlers.
 */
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

  app.use('/api', createEnvironmentRouter(readLimiter));
  app.use('/api', createProfileRouter(readLimiter, writeLimiter));
  app.use('/api', createAiRouter(readLimiter, aiLimiter));
  app.use('/api', createImpactRouter(readLimiter));
  app.use('/api', createCommunityRouter(readLimiter, writeLimiter));

  app.use(jsonErrorHandler);
  app.use(globalErrorHandler);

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
