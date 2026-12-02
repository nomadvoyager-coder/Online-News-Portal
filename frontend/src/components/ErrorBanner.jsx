import { BUTTON_LABELS } from '../labels.js';

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;

  return (
    <div className="error-banner" role="alert" data-testid="error-banner">
      <span>{message}</span>
      {onRetry ? (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onRetry}
          data-testid="retry-button"
        >
          {BUTTON_LABELS.tryAgain}
        </button>
      ) : null}
    </div>
  );
}
