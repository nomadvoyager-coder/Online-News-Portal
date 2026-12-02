import { AppError } from '../utils/errors.js';

/**
 * Central Express error handler returning consistent JSON error envelopes.
 */
export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400 && 'body' in err)) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Malformed JSON request body',
      },
    });
  }

  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request body exceeds the 200 KB limit',
      },
    });
  }

  if (err instanceof AppError) {
    const payload = {
      code: err.code,
      message: err.message,
    };
    if (err.fields !== undefined) {
      payload.fields = err.fields;
    }
    if (err.reason !== undefined) {
      payload.reason = err.reason;
    }
    return res.status(err.status).json({ error: payload });
  }

  console.error('[error] Unexpected error:', err?.message || 'Unknown error');
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
  });
}
