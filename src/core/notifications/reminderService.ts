import type {
  CalendarEvent,
  FiredReminder,
  NumeralSystem,
} from '../../types/calendar';
import { formatTimeDisplay } from '../calendar/format';
import { addDays, parseCanonicalDate } from '../calendar/jalali';
import { expandEventsInRange } from '../events/eventService';

export interface DueReminderNotification {
  key: string;
  event: CalendarEvent;
  date: string;
  offsetMinutes: number;
  title: string;
  body: string;
  isMissed: boolean;
}

export const REMINDER_OFFSET_OPTIONS = [
  { value: 0, labelFa: 'در زمان رویداد' },
  { value: 5, labelFa: '۵ دقیقه قبل' },
  { value: 15, labelFa: '۱۵ دقیقه قبل' },
  { value: 30, labelFa: '۳۰ دقیقه قبل' },
  { value: 60, labelFa: '۱ ساعت قبل' },
  { value: 1440, labelFa: '۱ روز قبل' },
] as const;

export function getReminderLabel(minutes: number): string {
  const found = REMINDER_OFFSET_OPTIONS.find((o) => o.value === minutes);
  if (found) return found.labelFa;
  if (minutes >= 1440 && minutes % 1440 === 0) {
    return `${minutes / 1440} روز قبل`;
  }
  if (minutes >= 60 && minutes % 60 === 0) {
    return `${minutes / 60} ساعت قبل`;
  }
  return `${minutes} دقیقه قبل`;
}

function getEventTriggerMs(canonicalDate: string, startTime: string | undefined, offsetMinutes: number): number {
  const g = parseCanonicalDate(canonicalDate);
  const [hh, mm] = startTime ? startTime.split(':').map(Number) : [9, 0];
  const dt = new Date(g.year, g.month - 1, g.day, hh || 0, mm || 0, 0, 0);
  return dt.getTime() - offsetMinutes * 60000;
}

/**
 * Finds due and recently missed reminders (within the last 24h) while deduplicating fired keys.
 */
export function collectDueReminders(
  events: CalendarEvent[],
  firedReminders: FiredReminder[],
  todayCanonical: string,
  nowMs: number,
  numerals: NumeralSystem = 'fa'
): DueReminderNotification[] {
  const firedSet = new Set(firedReminders.map((r) => r.key));
  const rangeStart = addDays(todayCanonical, -1);
  const rangeEnd = addDays(todayCanonical, 2);
  const occurrences = expandEventsInRange(events, rangeStart, rangeEnd);

  const due: DueReminderNotification[] = [];
  const MISSED_WINDOW_MS = 24 * 60 * 60 * 1000;

  for (const occ of occurrences) {
    if (!occ.event.reminders || occ.event.reminders.length === 0) continue;
    for (const offset of occ.event.reminders) {
      const key = `${occ.event.id}::${occ.date}::${offset}`;
      if (firedSet.has(key)) continue;

      const triggerMs = getEventTriggerMs(
        occ.date,
        occ.event.allDay ? '09:00' : occ.event.startTime,
        offset
      );
      const elapsed = nowMs - triggerMs;
      if (elapsed >= 0 && elapsed <= MISSED_WINDOW_MS) {
        const isMissed = elapsed > 2 * 60 * 1000;
        const timePart = occ.event.allDay
          ? 'تمام روز'
          : `ساعت ${formatTimeDisplay(occ.event.startTime, numerals)}`;
        due.push({
          key,
          event: occ.event,
          date: occ.date,
          offsetMinutes: offset,
          title: isMissed ? `یادآور از دست رفته: ${occ.event.title}` : occ.event.title,
          body: `${timePart}${occ.event.location ? ` · ${occ.event.location}` : ''} · ${getReminderLabel(offset)}`,
          isMissed,
        });
      }
    }
  }

  return due;
}

export function triggerBrowserNotification(title: string, body: string): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    new Notification(title, {
      body,
      dir: 'rtl',
      lang: 'fa',
    });
    return true;
  } catch {
    return false;
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}
