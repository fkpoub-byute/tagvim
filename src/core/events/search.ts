import type { CalendarEvent, HolidayRecord } from '../../types/calendar';
import { HOLIDAY_CATEGORY_LABELS } from '../../data/holidays/iranHolidays';
import { normalizePersianText } from '../calendar/format';
import { EVENT_CATEGORY_META } from './eventService';

export interface SearchResults {
  events: CalendarEvent[];
  holidays: HolidayRecord[];
}

export function searchEventsAndHolidays(
  query: string,
  events: CalendarEvent[],
  holidays: HolidayRecord[]
): SearchResults {
  const normalized = normalizePersianText(query);
  if (!normalized) return { events: [], holidays: [] };

  const tokens = normalized.split(/\s+/).filter(Boolean);

  const matchedEvents = events.filter((ev) => {
    const haystack = normalizePersianText(
      [
        ev.title,
        ev.description ?? '',
        ev.location ?? '',
        ev.notes ?? '',
        EVENT_CATEGORY_META[ev.category]?.labelFa ?? '',
        ev.startDate,
      ].join(' ')
    );
    return tokens.every((t) => haystack.includes(t));
  });

  const matchedHolidays = holidays.filter((h) => {
    const haystack = normalizePersianText(
      [
        h.title,
        h.description,
        HOLIDAY_CATEGORY_LABELS[h.category] ?? '',
        h.source,
      ].join(' ')
    );
    return tokens.every((t) => haystack.includes(t));
  });

  return { events: matchedEvents, holidays: matchedHolidays };
}
