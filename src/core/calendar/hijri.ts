import type { CanonicalDate, HijriConvention, SimpleDate, VerificationStatus } from '../../types/calendar';
import { addDays, parseCanonicalDate, toCanonicalDate } from './jalali';

/**
 * Islamic Hijri (Lunar) Calendar Engine.
 * Supports:
 * 1) 'astronomical' (Umm al-Qura via browser Intl when available, falling back to Kuwaiti tabular)
 * 2) 'civil' (Tabular Islamic calendar — deterministic arithmetical approximation)
 * Plus user-configurable ±2 day adjustment for regional crescent sighting differences.
 *
 * IMPORTANT: Calculated lunar dates are explicitly flagged as `verification: 'calculated'`
 * so the UI never misrepresents calculated estimates as officially verified Iranian rulings.
 */

const GREGORIAN_TO_JDN = (gy: number, gm: number, gd: number): number => {
  const a = Math.floor((14 - gm) / 12);
  const y = gy + 4800 - a;
  const m = gm + 12 * a - 3;
  return (
    gd +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
};

const JDN_TO_GREGORIAN = (jdn: number): SimpleDate => {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return { year, month, day };
};

/** Arithmetical Tabular Islamic Calendar (30-year cycle) */
function gregorianToCivilHijri(gy: number, gm: number, gd: number): SimpleDate {
  const jdn = GREGORIAN_TO_JDN(gy, gm, gd);
  let l = jdn - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return { year, month, day };
}

function civilHijriToGregorian(hy: number, hm: number, hd: number): SimpleDate {
  const jdn =
    Math.floor((11 * hy + 3) / 30) +
    354 * hy +
    30 * hm -
    Math.floor((hm - 1) / 2) +
    hd +
    1948440 -
    385;
  return JDN_TO_GREGORIAN(jdn);
}

let intlHijriSupported: boolean | null = null;
let ummFormatter: Intl.DateTimeFormat | null = null;

function getUmmAlQuraFormatter(): Intl.DateTimeFormat | null {
  if (intlHijriSupported === false) return null;
  if (ummFormatter) return ummFormatter;
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    // Verify the runtime actually switched away from Gregorian
    const sample = fmt.formatToParts(new Date(Date.UTC(2025, 0, 1)));
    const y = Number(sample.find((p) => p.type === 'year')?.value ?? 2025);
    if (y > 1400 && y < 1500) {
      ummFormatter = fmt;
      intlHijriSupported = true;
      return fmt;
    }
    intlHijriSupported = false;
    return null;
  } catch {
    intlHijriSupported = false;
    return null;
  }
}

export function isLeapHijriYear(hy: number): boolean {
  return (14 + 11 * hy) % 30 < 11;
}

export function getHijriMonthLength(hy: number, hm: number): number {
  if (hm === 12) return isLeapHijriYear(hy) ? 30 : 29;
  return hm % 2 === 1 ? 30 : 29;
}

export function isValidHijri(hy: number, hm: number, hd: number): boolean {
  if (!Number.isInteger(hy) || !Number.isInteger(hm) || !Number.isInteger(hd)) return false;
  if (hy < 1 || hy > 2000 || hm < 1 || hm > 12 || hd < 1 || hd > 30) return false;
  return hd <= getHijriMonthLength(hy, hm);
}

export function canonicalToHijri(
  canonical: CanonicalDate,
  convention: HijriConvention = 'astronomical',
  dayOffset: number = 0
): { date: SimpleDate; status: VerificationStatus } {
  const adjusted = dayOffset !== 0 ? addDays(canonical, dayOffset) : canonical;
  const g = parseCanonicalDate(adjusted);

  if (convention === 'astronomical') {
    const fmt = getUmmAlQuraFormatter();
    if (fmt) {
      const dt = new Date(Date.UTC(g.year, g.month - 1, g.day, 12, 0, 0));
      const parts = fmt.formatToParts(dt);
      const year = Number(parts.find((p) => p.type === 'year')?.value);
      const month = Number(parts.find((p) => p.type === 'month')?.value);
      const day = Number(parts.find((p) => p.type === 'day')?.value);
      if (year && month && day) {
        return { date: { year, month, day }, status: 'calculated' };
      }
    }
  }

  return {
    date: gregorianToCivilHijri(g.year, g.month, g.day),
    status: 'calculated',
  };
}

/** Converts Hijri date to canonical Gregorian date, respecting convention and offset */
export function hijriToCanonical(
  hy: number,
  hm: number,
  hd: number,
  convention: HijriConvention = 'astronomical',
  dayOffset: number = 0
): CanonicalDate {
  // Start with civil approximation
  const approxG = civilHijriToGregorian(hy, hm, hd);
  let candidate = toCanonicalDate(approxG.year, approxG.month, approxG.day);

  if (convention === 'astronomical' && getUmmAlQuraFormatter()) {
    // Refine within ±3 days against Umm al-Qura forward function so round-trips are exact
    for (let delta = -3; delta <= 3; delta++) {
      const probe = addDays(candidate, delta);
      const res = canonicalToHijri(probe, convention, dayOffset).date;
      if (res.year === hy && res.month === hm && res.day === hd) {
        return probe;
      }
    }
  }

  return dayOffset !== 0 ? addDays(candidate, -dayOffset) : candidate;
}

export function buildHijriMonthGrid(
  hy: number,
  hm: number,
  convention: HijriConvention = 'astronomical',
  dayOffset: number = 0
): CanonicalDate[] {
  const firstCanonical = hijriToCanonical(hy, hm, 1, convention, dayOffset);
  const g = parseCanonicalDate(firstCanonical);
  const jsDow = new Date(Date.UTC(g.year, g.month - 1, g.day)).getUTCDay();
  const persianDow = (jsDow + 1) % 7;
  const monthLen = getHijriMonthLength(hy, hm);
  const totalCells = Math.ceil((persianDow + monthLen) / 7) * 7;
  const start = addDays(firstCanonical, -persianDow);
  return Array.from({ length: totalCells }, (_, i) => addDays(start, i));
}

export function addHijriMonths(hy: number, hm: number, delta: number): { year: number; month: number } {
  const total = hy * 12 + (hm - 1) + delta;
  const year = Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12 + 1;
  return { year, month };
}
