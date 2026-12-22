import type {
  CanonicalDate,
  HijriConvention,
  HolidayCategory,
  ResolvedHoliday,
} from '../../types/calendar';
import { HOLIDAY_RECORDS } from '../../data/holidays/iranHolidays';
import { getEquivalentDates } from '../calendar/converter';
import { addDays, getCanonicalWeekday } from '../calendar/jalali';

export function getHolidaysForDate(
  canonical: CanonicalDate,
  enabledCategories: Record<HolidayCategory, boolean>,
  hijriConvention: HijriConvention = 'astronomical',
  hijriOffset: number = 0
): ResolvedHoliday[] {
  const eq = getEquivalentDates(canonical, hijriConvention, hijriOffset);
  const matches: ResolvedHoliday[] = [];

  for (const record of HOLIDAY_RECORDS) {
    if (!enabledCategories[record.category]) continue;
    if (record.calendar === 'jalali') {
      if (
        (record.year === undefined || record.year === eq.jalali.year) &&
        eq.jalali.month === record.month &&
        eq.jalali.day === record.day
      ) {
        matches.push({ ...record, canonicalDate: canonical });
      }
    } else if (record.calendar === 'gregorian') {
      if (
        (record.year === undefined || record.year === eq.gregorian.year) &&
        eq.gregorian.month === record.month &&
        eq.gregorian.day === record.day
      ) {
        matches.push({ ...record, canonicalDate: canonical });
      }
    } else if (record.calendar === 'hijri') {
      if (
        (record.year === undefined || record.year === eq.hijri.year) &&
        eq.hijri.month === record.month &&
        eq.hijri.day === record.day
      ) {
        matches.push({ ...record, canonicalDate: canonical });
      }
    }
  }

  return matches;
}

/**
 * Checks whether a canonical date is an official holiday (including Fridays in Iran).
 */
export function isOfficialHolidayDate(
  canonical: CanonicalDate,
  holidays: ResolvedHoliday[],
  includeFriday: boolean = true
): boolean {
  if (includeFriday) {
    const { persianWeekday } = getCanonicalWeekday(canonical);
    if (persianWeekday === 6) return true;
  }
  return holidays.some((h) => h.isOfficialHoliday);
}

/**
 * Dynamic Iranian cultural occasion: Chaharshanbe Suri (last Wednesday eve of the Jalali year).
 */
export function getChaharshanbeSuriDate(jalaliYear: number, hijriEqNowruz: CanonicalDate): CanonicalDate {
  // Walk backwards from 1 day before Nowruz to find the last Tuesday (eve of Wednesday)
  let d = addDays(hijriEqNowruz, -1);
  for (let i = 0; i < 7; i++) {
    const { jsWeekday } = getCanonicalWeekday(d);
    if (jsWeekday === 2) return d; // Tuesday (شب چهارشنبه)
    d = addDays(d, -1);
  }
  void jalaliYear;
  return addDays(hijriEqNowruz, -3);
}

export function getUpcomingHolidays(
  fromCanonical: CanonicalDate,
  daysAhead: number,
  enabledCategories: Record<HolidayCategory, boolean>,
  hijriConvention: HijriConvention = 'astronomical',
  hijriOffset: number = 0
): ResolvedHoliday[] {
  const results: ResolvedHoliday[] = [];
  for (let i = 0; i <= daysAhead; i++) {
    const date = addDays(fromCanonical, i);
    const list = getHolidaysForDate(date, enabledCategories, hijriConvention, hijriOffset);
    results.push(...list);
  }
  return results;
}
