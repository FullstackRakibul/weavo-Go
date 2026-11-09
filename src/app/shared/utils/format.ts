/**
 * Shared, framework-free formatting helpers.
 * Pipes in `shared/pipes` wrap these for templates.
 */

const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

/** 160233 → "156 KB". Uses 1024 steps, one decimal below 10 units. */
export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < SIZE_UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  const rounded = value < 10 ? value.toFixed(1).replace(/\.0$/, '') : Math.round(value).toString();
  return `${rounded} ${SIZE_UNITS[unit]}`;
}

/** 160233 → "160,233 bytes" (for tooltips). */
export function formatExactBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) return '';
  return `${bytes.toLocaleString('en-US')} bytes`;
}

export const DHAKA_TZ = 'Asia/Dhaka';

/** Absolute date-time in Asia/Dhaka, e.g. "9 Nov 2026, 2:49 PM". */
export function formatDhakaDateTime(iso: string | null | undefined): string {
  const date = parseDate(iso);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: DHAKA_TZ,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/** Short date in Asia/Dhaka, e.g. "9 Nov 2026". */
export function formatDhakaDate(iso: string | null | undefined): string {
  const date = parseDate(iso);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: DHAKA_TZ,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/** "just now", "5 min ago", "3 h ago", "yesterday", "4 days ago", else a short date. */
export function formatRelative(iso: string | null | undefined, now: number = Date.now()): string {
  const date = parseDate(iso);
  if (!date) return '—';
  const diffSec = Math.round((now - date.getTime()) / 1000);
  if (diffSec < 45) return 'just now';
  const min = Math.round(diffSec / 60);
  if (min < 60) return `${min} min ago`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return formatDhakaDate(iso);
}

function parseDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}
