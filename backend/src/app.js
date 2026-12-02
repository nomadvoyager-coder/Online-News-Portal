import express from 'express';
import { AppError } from './utils/errors.js';
import { errorHandler } from './middleware/errorHandler.js';

/**
 * Builds and configures the Express application.
 */
export function createApp() {
  const app = express();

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

  app.use('/api', (_req, _res, next) => {
    next(new AppError(404, 'NOT_FOUND', 'Endpoint not found'));
  });

  app.use(errorHandler);

  return app;
}
