/**
 * Returns the current UTC timestamp in ISO-8601 format.
 */
export function nowIso() {
  return new Date().toISOString();
}

/**
 * Returns an ISO-8601 UTC timestamp offset by the given number of days before baseDate.
 */
export function daysAgoIso(days, baseDate = new Date()) {
  return new Date(baseDate.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Returns an ISO-8601 UTC timestamp offset by the given number of minutes before baseDate.
 */
export function minutesAgoIso(minutes, baseDate = new Date()) {
  return new Date(baseDate.getTime() - minutes * 60 * 1000).toISOString();
}
