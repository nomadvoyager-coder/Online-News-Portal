import express from 'express';
import { env } from './config/env.js';
import { getDb } from './db/connection.js';
import { seedIfEmpty } from './db/seed.js';
import { createAuthRouter } from './routes/auth.js';
import { createJournalistRouter } from './routes/journalist.js';
import { createPublisherRouter } from './routes/publisher.js';
import { createPublicRouter } from './routes/public.js';
import { createInteractionsRouter } from './routes/interactions.js';
import { AppError } from './utils/errors.js';
import { errorHandler } from './middleware/errorHandler.js';

/**
 * Builds and configures the Express application.
 */
export function createApp(options = {}) {
  const db = options.db || getDb();
  const googleClientId =
    options.googleClientId !== undefined ? options.googleClientId : env.googleClientId;
  const jwtSecret = options.jwtSecret || env.jwtSecret;
  const jwtExpiresIn = options.jwtExpiresIn || env.jwtExpiresIn;
  const publicBaseUrl =
    options.publicBaseUrl !== undefined ? options.publicBaseUrl : env.publicBaseUrl;
  const mildFilterEnabled =
    options.mildFilterEnabled !== undefined ? options.mildFilterEnabled : env.mildFilterEnabled;

  if (options.seed !== false) {
    seedIfEmpty(db);
  }

  const app = express();
  app.locals.db = db;
  app.locals.jwtSecret = jwtSecret;

  app.use((req, res, next) => {
    const start = process.hrtime.bigint();
    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
      const cleanPath = req.originalUrl.split('?')[0];
      console.log(`${req.method} ${cleanPath} ${res.statusCode} ${durationMs.toFixed(1)}ms`);
    });
    next();
  });

  app.use(express.json({ limit: '200kb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use(
    '/api/auth',
    createAuthRouter({
      db,
      googleClientId,
      jwtSecret,
      jwtExpiresIn,
      oauthClient: options.oauthClient,
    })
  );

  app.use('/api/journalist', createJournalistRouter({ db }));
  app.use('/api/publisher', createPublisherRouter({ db }));
  app.use('/api', createPublicRouter({ db }));
  app.use(
    '/api/articles',
    createInteractionsRouter({ db, publicBaseUrl, mildFilterEnabled })
  );

  app.use('/api', (_req, _res, next) => {
    next(new AppError(404, 'NOT_FOUND', 'Endpoint not found'));
  });

  app.use(errorHandler);

  return app;
}
