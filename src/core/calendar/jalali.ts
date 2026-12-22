import {
  isLeapJalaaliYear,
  isValidJalaaliDate,
  jalaaliMonthLength,
  toGregorian,
  toJalaali,
} from 'jalaali-js';
import type { CanonicalDate, SimpleDate } from '../../types/calendar';
import { jsWeekdayToPersianIndex, pad2 } from './format';

const jToGCache = new Map<string, SimpleDate>();
const gToJCache = new Map<string, SimpleDate>();
const MAX_CACHE = 4000;

function trimCache<K, V>(map: Map<K, V>) {
  if (map.size > MAX_CACHE) {
    const firstKey = map.keys().next().value;
    if (firstKey !== undefined) map.delete(firstKey);
  }
}

export function parseCanonicalDate(canonical: CanonicalDate): SimpleDate {
  const [y, m, d] = canonical.split('-').map(Number);
  return { year: y, month: m, day: d };
}

export function toCanonicalDate(year: number, month: number, day: number): CanonicalDate {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function isValidGregorianDate(gy: number, gm: number, gd: number): boolean {
  if (!Number.isInteger(gy) || !Number.isInteger(gm) || !Number.isInteger(gd)) return false;
  if (gy < 1 || gy > 9999 || gm < 1 || gm > 12 || gd < 1 || gd > 31) return false;
  const dt = new Date(Date.UTC(gy, gm - 1, gd));
  return dt.getUTCFullYear() === gy && dt.getUTCMonth() === gm - 1 && dt.getUTCDate() === gd;
}

export function isValidJalali(jy: number, jm: number, jd: number): boolean {
  if (!Number.isInteger(jy) || !Number.isInteger(jm) || !Number.isInteger(jd)) return false;
  if (jy < 1 || jy > 3177) return false;
  return isValidJalaaliDate(jy, jm, jd);
}

export function isLeapJalali(jy: number): boolean {
  return isLeapJalaaliYear(jy);
}

export function getJalaliMonthLength(jy: number, jm: number): number {
  return jalaaliMonthLength(jy, jm);
}

export function getGregorianMonthLength(gy: number, gm: number): number {
  return new Date(Date.UTC(gy, gm, 0)).getUTCDate();
}

export function gregorianToJalali(gy: number, gm: number, gd: number): SimpleDate {
  const key = `${gy}-${gm}-${gd}`;
  const cached = gToJCache.get(key);
  if (cached) return cached;
  const res = toJalaali(gy, gm, gd);
  const val: SimpleDate = { year: res.jy, month: res.jm, day: res.jd };
  trimCache(gToJCache);
  gToJCache.set(key, val);
  return val;
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): SimpleDate {
  const key = `${jy}-${jm}-${jd}`;
  const cached = jToGCache.get(key);
  if (cached) return cached;
  const res = toGregorian(jy, jm, jd);
  const val: SimpleDate = { year: res.gy, month: res.gm, day: res.gd };
  trimCache(jToGCache);
  jToGCache.set(key, val);
  return val;
}

export function canonicalToJalali(canonical: CanonicalDate): SimpleDate {
  const g = parseCanonicalDate(canonical);
  return gregorianToJalali(g.year, g.month, g.day);
}

export function jalaliToCanonical(jy: number, jm: number, jd: number): CanonicalDate {
  const g = jalaliToGregorian(jy, jm, jd);
  return toCanonicalDate(g.year, g.month, g.day);
}

export function getCanonicalWeekday(canonical: CanonicalDate): {
  jsWeekday: number;
  persianWeekday: number;
} {
  const { year, month, day } = parseCanonicalDate(canonical);
  const jsWeekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { jsWeekday, persianWeekday: jsWeekdayToPersianIndex(jsWeekday) };
}

export function addDays(canonical: CanonicalDate, delta: number): CanonicalDate {
  const { year, month, day } = parseCanonicalDate(canonical);
  const dt = new Date(Date.UTC(year, month - 1, day + delta));
  return toCanonicalDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function diffDays(fromCanonical: CanonicalDate, toCanonical: CanonicalDate): number {
  const a = parseCanonicalDate(fromCanonical);
  const b = parseCanonicalDate(toCanonical);
  const msA = Date.UTC(a.year, a.month - 1, a.day);
  const msB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((msB - msA) / 86400000);
}

export function addJalaliMonths(jy: number, jm: number, delta: number): { year: number; month: number } {
  const total = jy * 12 + (jm - 1) + delta;
  const year = Math.floor(total / 12);
  const month = (total % 12 + 12) % 12 + 1;
  return { year, month };
}

export function addGregorianMonths(gy: number, gm: number, delta: number): { year: number; month: number } {
  const total = gy * 12 + (gm - 1) + delta;
  const year = Math.floor(total / 12);
  const month = (total % 12 + 12) % 12 + 1;
  return { year, month };
}

/** Returns Saturday-first 42-cell (or 35-cell when tight) canonical date grid for a Jalali month */
export function buildJalaliMonthGrid(jy: number, jm: number): CanonicalDate[] {
  const firstCanonical = jalaliToCanonical(jy, jm, 1);
  const { persianWeekday } = getCanonicalWeekday(firstCanonical);
  const monthLen = getJalaliMonthLength(jy, jm);
  const totalCells = Math.ceil((persianWeekday + monthLen) / 7) * 7;
  const startCanonical = addDays(firstCanonical, -persianWeekday);
  const cells: CanonicalDate[] = [];
  for (let i = 0; i < totalCells; i++) {
    cells.push(addDays(startCanonical, i));
  }
  return cells;
}

/** Returns Saturday-first canonical date grid for a Gregorian month */
export function buildGregorianMonthGrid(gy: number, gm: number): CanonicalDate[] {
  const firstCanonical = toCanonicalDate(gy, gm, 1);
  const { persianWeekday } = getCanonicalWeekday(firstCanonical);
  const monthLen = getGregorianMonthLength(gy, gm);
  const totalCells = Math.ceil((persianWeekday + monthLen) / 7) * 7;
  const startCanonical = addDays(firstCanonical, -persianWeekday);
  const cells: CanonicalDate[] = [];
  for (let i = 0; i < totalCells; i++) {
    cells.push(addDays(startCanonical, i));
  }
  return cells;
}

/** Returns the 7 canonical dates of the Saturday-first week containing `canonical` */
export function getWeekDates(canonical: CanonicalDate): CanonicalDate[] {
  const { persianWeekday } = getCanonicalWeekday(canonical);
  const saturday = addDays(canonical, -persianWeekday);
  return Array.from({ length: 7 }, (_, i) => addDays(saturday, i));
}

export function getJalaliYearWeekNumber(canonical: CanonicalDate): number {
  const j = canonicalToJalali(canonical);
  const firstOfYear = jalaliToCanonical(j.year, 1, 1);
  const { persianWeekday: firstDow } = getCanonicalWeekday(firstOfYear);
  const dayOfYear = diffDays(firstOfYear, canonical);
  return Math.floor((dayOfYear + firstDow) / 7) + 1;
}

/** Returns the exact canonical date of Nowruz (1 Farvardin) for a given Jalali year */
export function getNowruzDate(jy: number): CanonicalDate {
  return jalaliToCanonical(jy, 1, 1);
}
