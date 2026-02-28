/**
 * Returns the difference in whole months between two ISO date strings.
 * Clamped to minimum 1.
 */
export function monthsBetween(startISO: string, endISO: string): number {
  const start = new Date(startISO);
  const end = new Date(endISO);
  const months =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth());
  return Math.max(1, months);
}

/**
 * Adds N months to an ISO date string, returns "YYYY-MM-DD".
 */
export function addMonths(dateISO: string, months: number): string {
  const d = new Date(dateISO);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split('T')[0];
}

/**
 * Returns today's date as "YYYY-MM-DD".
 */
export function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Formats a date range as "Jun 1 – Aug 31, 2025".
 */
export function formatDateRange(startISO: string, endISO: string): string {
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', timeZone: 'UTC' };
  const startDate = new Date(startISO + 'T00:00:00Z');
  const endDate = new Date(endISO + 'T00:00:00Z');
  const endYear = endDate.getUTCFullYear();
  const startStr = startDate.toLocaleDateString('en-US', opts);
  const endStr = endDate.toLocaleDateString('en-US', { ...opts, year: 'numeric' });
  // If same year as end, omit year from start
  const startYear = startDate.getUTCFullYear();
  if (startYear === endYear) {
    return `${startStr} – ${endStr}`;
  }
  const startFull = startDate.toLocaleDateString('en-US', { ...opts, year: 'numeric' });
  return `${startFull} – ${endStr}`;
}

/**
 * Formats a single ISO date as "Jun 1, 2025".
 */
export function formatDate(dateISO: string): string {
  const d = new Date(dateISO + 'T00:00:00Z');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}
