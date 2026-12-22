import type {
  CalendarSystem,
  CanonicalDate,
  EquivalentDates,
  HijriConvention,
  NumeralSystem,
  SimpleDate,
} from '../../types/calendar';
import {
  GREGORIAN_MONTH_NAMES_EN,
  GREGORIAN_MONTH_NAMES_FA,
  HIJRI_MONTH_NAMES,
  JALALI_MONTH_NAMES,
  WEEKDAY_NAMES_FA,
  formatNumber,
} from './format';
import { canonicalToHijri, hijriToCanonical } from './hijri';
import {
  canonicalToJalali,
  diffDays,
  getCanonicalWeekday,
  jalaliToCanonical,
  parseCanonicalDate,
  toCanonicalDate,
} from './jalali';

export function getEquivalentDates(
  canonical: CanonicalDate,
  hijriConvention: HijriConvention = 'astronomical',
  hijriOffset: number = 0
): EquivalentDates {
  const gregorian = parseCanonicalDate(canonical);
  const jalali = canonicalToJalali(canonical);
  const hijriRes = canonicalToHijri(canonical, hijriConvention, hijriOffset);
  const { jsWeekday, persianWeekday } = getCanonicalWeekday(canonical);

  return {
    canonical,
    jalali,
    gregorian,
    hijri: hijriRes.date,
    hijriStatus: hijriRes.status,
    weekdayIndex: persianWeekday,
    jsWeekday,
  };
}

export function dateInCalendarToCanonical(
  calendar: CalendarSystem,
  date: SimpleDate,
  hijriConvention: HijriConvention = 'astronomical',
  hijriOffset: number = 0
): CanonicalDate {
  if (calendar === 'jalali') return jalaliToCanonical(date.year, date.month, date.day);
  if (calendar === 'hijri') return hijriToCanonical(date.year, date.month, date.day, hijriConvention, hijriOffset);
  return toCanonicalDate(date.year, date.month, date.day);
}

export function formatDateLong(
  date: SimpleDate,
  calendar: CalendarSystem,
  numerals: NumeralSystem = 'fa',
  includeWeekday?: number
): string {
  const day = formatNumber(date.day, numerals);
  const year = formatNumber(date.year, numerals);
  const weekday = includeWeekday !== undefined ? `${WEEKDAY_NAMES_FA[includeWeekday]}، ` : '';
  if (calendar === 'jalali') {
    return `${weekday}${day} ${JALALI_MONTH_NAMES[date.month - 1]} ${year}`;
  }
  if (calendar === 'hijri') {
    return `${weekday}${day} ${HIJRI_MONTH_NAMES[date.month - 1]} ${year}`;
  }
  return `${weekday}${day} ${GREGORIAN_MONTH_NAMES_FA[date.month - 1]} ${year}`;
}

export function formatGregorianEnglish(date: SimpleDate): string {
  return `${date.day} ${GREGORIAN_MONTH_NAMES_EN[date.month - 1]} ${date.year}`;
}

export function getMonthLabel(month: number, calendar: CalendarSystem): string {
  if (calendar === 'jalali') return JALALI_MONTH_NAMES[month - 1] ?? '';
  if (calendar === 'hijri') return HIJRI_MONTH_NAMES[month - 1] ?? '';
  return GREGORIAN_MONTH_NAMES_FA[month - 1] ?? '';
}

export function getRelativeDateLabel(
  target: CanonicalDate,
  today: CanonicalDate,
  numerals: NumeralSystem = 'fa'
): string {
  const d = diffDays(today, target);
  if (d === 0) return 'امروز';
  if (d === 1) return 'فردا';
  if (d === 2) return 'پس‌فردا';
  if (d === -1) return 'دیروز';
  if (d > 2 && d <= 7) return `${formatNumber(d, numerals)} روز دیگر`;
  if (d > 7 && d <= 30) return `در ${formatNumber(d, numerals)} روز آینده`;
  if (d < -1) return `${formatNumber(Math.abs(d), numerals)} روز پیش`;
  return formatDateLong(canonicalToJalali(target), 'jalali', numerals);
}
