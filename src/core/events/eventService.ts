import type {
  CalendarEvent,
  CanonicalDate,
  EventOccurrence,
  RecurrenceEditScope,
} from '../../types/calendar';
import {
  addDays,
  addGregorianMonths,
  addJalaliMonths,
  canonicalToJalali,
  diffDays,
  getGregorianMonthLength,
  getJalaliMonthLength,
  jalaliToCanonical,
  parseCanonicalDate,
  toCanonicalDate,
} from '../calendar/jalali';

export function createEventId(): string {
  return `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Advances a canonical date by `step` recurrence units using the event's anchor calendar
 * (so monthly/yearly Persian events stick to their Solar Hijri day and handle leap years cleanly).
 */
export function advanceRecurrenceDate(
  startCanonical: CanonicalDate,
  event: CalendarEvent,
  stepIndex: number
): CanonicalDate {
  const { frequency, interval = 1, anchorCalendar } = event.recurrence;
  const step = Math.max(1, interval) * stepIndex;

  if (frequency === 'daily' || frequency === 'custom') {
    return addDays(startCanonical, step);
  }
  if (frequency === 'weekly') {
    return addDays(startCanonical, step * 7);
  }
  if (frequency === 'monthly') {
    if (anchorCalendar === 'jalali') {
      const j = canonicalToJalali(startCanonical);
      const next = addJalaliMonths(j.year, j.month, step);
      const clampedDay = Math.min(j.day, getJalaliMonthLength(next.year, next.month));
      return jalaliToCanonical(next.year, next.month, clampedDay);
    }
    const g = parseCanonicalDate(startCanonical);
    const next = addGregorianMonths(g.year, g.month, step);
    const clampedDay = Math.min(g.day, getGregorianMonthLength(next.year, next.month));
    return toCanonicalDate(next.year, next.month, clampedDay);
  }
  if (frequency === 'yearly') {
    if (anchorCalendar === 'jalali') {
      const j = canonicalToJalali(startCanonical);
      const nextYear = j.year + step;
      // Handle Esfand 30 in non-leap years -> clamp to Esfand 29
      const clampedDay = Math.min(j.day, getJalaliMonthLength(nextYear, j.month));
      return jalaliToCanonical(nextYear, j.month, clampedDay);
    }
    const g = parseCanonicalDate(startCanonical);
    const nextYear = g.year + step;
    const clampedDay = Math.min(g.day, getGregorianMonthLength(nextYear, g.month));
    return toCanonicalDate(nextYear, g.month, clampedDay);
  }
  return startCanonical;
}

/**
 * Expands events (including recurring series and multi-day spans) inside [rangeStart, rangeEnd].
 */
export function expandEventsInRange(
  events: CalendarEvent[],
  rangeStart: CanonicalDate,
  rangeEnd: CanonicalDate
): EventOccurrence[] {
  const occurrences: EventOccurrence[] = [];

  for (const event of events) {
    const exceptions = new Set(event.recurrence.exceptions ?? []);

    if (event.recurrence.frequency === 'none') {
      const spanEnd = event.endDate && event.endDate >= event.startDate ? event.endDate : event.startDate;
      let cursor = event.startDate < rangeStart ? rangeStart : event.startDate;
      const limit = spanEnd > rangeEnd ? rangeEnd : spanEnd;
      while (cursor <= limit) {
        if (!exceptions.has(cursor)) {
          occurrences.push({
            event,
            date: cursor,
            occurrenceKey: `${event.id}::${cursor}`,
            isRecurringInstance: false,
          });
        }
        cursor = addDays(cursor, 1);
      }
      continue;
    }

    // Recurring event expansion with hard safety bound
    const maxCount = event.recurrence.count ?? 400;
    const until = event.recurrence.until;
    const approxGap = diffDays(event.startDate, rangeEnd);
    if (approxGap < 0) continue;

    for (let i = 0; i < maxCount; i++) {
      const date = advanceRecurrenceDate(event.startDate, event, i);
      if (date > rangeEnd) break;
      if (until && date > until) break;
      if (date >= rangeStart && !exceptions.has(date)) {
        occurrences.push({
          event,
          date,
          occurrenceKey: `${event.id}::${date}`,
          isRecurringInstance: true,
        });
      }
    }
  }

  // Sort chronologically by date, then all-day first, then startTime
  occurrences.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.event.allDay !== b.event.allDay) return a.event.allDay ? -1 : 1;
    return (a.event.startTime ?? '').localeCompare(b.event.startTime ?? '');
  });

  return occurrences;
}

export function groupOccurrencesByDate(
  occurrences: EventOccurrence[]
): Record<CanonicalDate, EventOccurrence[]> {
  const map: Record<CanonicalDate, EventOccurrence[]> = {};
  for (const occ of occurrences) {
    if (!map[occ.date]) map[occ.date] = [];
    map[occ.date].push(occ);
  }
  return map;
}

export function duplicateEvent(event: CalendarEvent): CalendarEvent {
  const now = new Date().toISOString();
  return {
    ...event,
    id: createEventId(),
    title: `${event.title} (کپی)`,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Deletes an event or occurrence respecting scope ('this' | 'future' | 'all').
 */
export function deleteEventWithScope(
  events: CalendarEvent[],
  targetId: string,
  occurrenceDate: CanonicalDate,
  scope: RecurrenceEditScope
): CalendarEvent[] {
  const target = events.find((e) => e.id === targetId);
  if (!target) return events;

  if (target.recurrence.frequency === 'none' || scope === 'all') {
    return events.filter((e) => e.id !== targetId);
  }

  if (scope === 'this') {
    const nextExceptions = Array.from(
      new Set([...(target.recurrence.exceptions ?? []), occurrenceDate])
    );
    return events.map((e) =>
      e.id === targetId
        ? {
            ...e,
            recurrence: { ...e.recurrence, exceptions: nextExceptions },
            updatedAt: new Date().toISOString(),
          }
        : e
    );
  }

  // scope === 'future'
  if (occurrenceDate <= target.startDate) {
    return events.filter((e) => e.id !== targetId);
  }
  const previousDay = addDays(occurrenceDate, -1);
  return events.map((e) =>
    e.id === targetId
      ? {
          ...e,
          recurrence: { ...e.recurrence, until: previousDay },
          updatedAt: new Date().toISOString(),
        }
      : e
  );
}

/**
 * Edits an event or splits recurring series respecting scope ('this' | 'future' | 'all').
 */
export function updateEventWithScope(
  events: CalendarEvent[],
  originalId: string,
  occurrenceDate: CanonicalDate,
  updatedData: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>,
  scope: RecurrenceEditScope
): CalendarEvent[] {
  const target = events.find((e) => e.id === originalId);
  if (!target) return events;
  const now = new Date().toISOString();

  if (target.recurrence.frequency === 'none' || scope === 'all') {
    return events.map((e) =>
      e.id === originalId ? { ...e, ...updatedData, updatedAt: now } : e
    );
  }

  if (scope === 'this') {
    // Exclude this date from original series and insert a standalone override event
    const nextExceptions = Array.from(
      new Set([...(target.recurrence.exceptions ?? []), occurrenceDate])
    );
    const detached: CalendarEvent = {
      ...updatedData,
      id: createEventId(),
      startDate: updatedData.startDate || occurrenceDate,
      recurrence: { frequency: 'none', interval: 1, anchorCalendar: updatedData.recurrence.anchorCalendar },
      createdAt: now,
      updatedAt: now,
    };
    return [
      ...events.map((e) =>
        e.id === originalId
          ? { ...e, recurrence: { ...e.recurrence, exceptions: nextExceptions }, updatedAt: now }
          : e
      ),
      detached,
    ];
  }

  // scope === 'future'
  if (occurrenceDate <= target.startDate) {
    return events.map((e) =>
      e.id === originalId ? { ...e, ...updatedData, updatedAt: now } : e
    );
  }
  const previousDay = addDays(occurrenceDate, -1);
  const newSeries: CalendarEvent = {
    ...updatedData,
    id: createEventId(),
    startDate: occurrenceDate,
    createdAt: now,
    updatedAt: now,
  };
  return [
    ...events.map((e) =>
      e.id === originalId
        ? { ...e, recurrence: { ...e.recurrence, until: previousDay }, updatedAt: now }
        : e
    ),
    newSeries,
  ];
}

export const EVENT_CATEGORY_META: Record<
  CalendarEvent['category'],
  { labelFa: string; defaultColor: string }
> = {
  personal: { labelFa: 'شخصی', defaultColor: '#2563eb' },
  work: { labelFa: 'کاری', defaultColor: '#0f766e' },
  family: { labelFa: 'خانوادگی', defaultColor: '#c2410c' },
  health: { labelFa: 'سلامت', defaultColor: '#15803d' },
  study: { labelFa: 'آموزشی', defaultColor: '#4338ca' },
  celebration: { labelFa: 'جشن و مناسبت', defaultColor: '#be123c' },
  travel: { labelFa: 'سفر', defaultColor: '#0369a1' },
  reminder: { labelFa: 'یادآور', defaultColor: '#a16207' },
};
