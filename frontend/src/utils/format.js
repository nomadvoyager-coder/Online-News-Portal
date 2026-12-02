const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return dateTimeFormatter.format(date);
}

export function isWithin24Hours(isoString) {
  if (!isoString) return false;
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return false;
  const diff = Date.now() - ts;
  return diff >= 0 && diff < 24 * 60 * 60 * 1000;
}

export function isImageMediaUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  const isHttpOrSeed = /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/seed-images/');
  if (!isHttpOrSeed) return false;
  const pathPart = trimmed.split(/[?#]/)[0];
  return /\.(jpe?g|png|webp|gif|svg)$/i.test(pathPart);
}

export function isSafeExternalUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return /^https?:\/\//i.test(url.trim());
}
