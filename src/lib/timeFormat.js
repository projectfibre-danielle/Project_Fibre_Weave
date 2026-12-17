const relativeFormatter =
  typeof Intl !== 'undefined' && typeof Intl.RelativeTimeFormat === 'function'
    ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
    : null;

const dateTimeFormatter =
  typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function'
    ? new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

export function formatRelativeTime(value, fallback = 'just now') {
  if (!value) return fallback;
  const ms = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(ms)) return fallback;

  const diffSeconds = Math.round((ms - Date.now()) / 1000);
  const absSeconds = Math.abs(diffSeconds);

  if (absSeconds < 45) return 'just now';

  if (!relativeFormatter) {
    return new Date(ms).toLocaleDateString();
  }

  const absMinutes = Math.round(absSeconds / 60);
  if (absMinutes < 60) {
    return relativeFormatter.format(Math.round(diffSeconds / 60), 'minute');
  }

  const absHours = Math.round(absMinutes / 60);
  if (absHours < 24) {
    return relativeFormatter.format(Math.round(diffSeconds / 3600), 'hour');
  }

  const absDays = Math.round(absHours / 24);
  if (absDays < 30) {
    return relativeFormatter.format(Math.round(diffSeconds / 86400), 'day');
  }

  const absMonths = Math.round(absDays / 30);
  if (absMonths < 12) {
    return relativeFormatter.format(Math.round(diffSeconds / (86400 * 30)), 'month');
  }

  return relativeFormatter.format(Math.round(diffSeconds / (86400 * 365)), 'year');
}

export function formatDateTime(value, fallback = '') {
  if (!value) return fallback;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return dateTimeFormatter ? dateTimeFormatter.format(date) : date.toLocaleString();
}
