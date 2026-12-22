import type { CanonicalDate } from '../../types/calendar';
import { pad2 } from './format';

export const DEFAULT_TIMEZONE = 'Asia/Tehran';

export const SUPPORTED_TIMEZONES = [
  { id: 'Asia/Tehran', labelFa: 'تهران (IRST / UTC+03:30)' },
  { id: 'Europe/London', labelFa: 'لندن (GMT / BST)' },
  { id: 'Europe/Berlin', labelFa: 'برلین / اروپای مرکزی (CET)' },
  { id: 'Europe/Istanbul', labelFa: 'استانبول (TRT / UTC+03:00)' },
  { id: 'Asia/Dubai', labelFa: 'دبی (GST / UTC+04:00)' },
  { id: 'America/Toronto', labelFa: 'تورنتو (EST / EDT)' },
  { id: 'America/New_York', labelFa: 'نیویورک (EST / EDT)' },
  { id: 'America/Los_Angeles', labelFa: 'لس‌آنجلس (PST / PDT)' },
  { id: 'Australia/Sydney', labelFa: 'سیدنی (AEST / AEDT)' },
  { id: 'UTC', labelFa: 'هماهنگ جهانی (UTC)' },
] as const;

export function getCanonicalToday(timezone: string = DEFAULT_TIMEZONE, now: Date = new Date()): CanonicalDate {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) {
      return `${y}-${m}-${d}`;
    }
  } catch {
    // Fallback to local clock if timezone identifier is unsupported
  }
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function getCurrentTimeInTimezone(
  timezone: string = DEFAULT_TIMEZONE,
  now: Date = new Date()
): { hours: number; minutes: number; formatted: string } {
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    const rawH = Number(parts.find((p) => p.type === 'hour')?.value ?? now.getHours());
    const hours = rawH === 24 ? 0 : rawH;
    const minutes = Number(parts.find((p) => p.type === 'minute')?.value ?? now.getMinutes());
    return {
      hours,
      minutes,
      formatted: `${pad2(hours)}:${pad2(minutes)}`,
    };
  } catch {
    const hours = now.getHours();
    const minutes = now.getMinutes();
    return { hours, minutes, formatted: `${pad2(hours)}:${pad2(minutes)}` };
  }
}

export function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
