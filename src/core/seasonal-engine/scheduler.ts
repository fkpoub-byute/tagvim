import type { CalendarEvent, CanonicalDate, HijriConvention } from '../../types/calendar';
import type { SeasonalDateRange, SeasonalThemeDefinition, ThemeSettings } from '../../types/theme';
import { getEquivalentDates } from '../calendar/converter';
import { addDays, diffDays } from '../calendar/jalali';
import { SEASONAL_THEMES, SEASONAL_THEME_MAP } from './seasonalThemes';

function mdKey(month: number, day: number): number {
  return month * 100 + day;
}

/**
 * Checks if (month, day) falls inside [range.start, range.end], correctly handling
 * ranges that wrap across year boundaries (e.g. 12/25 -> 01/12 or 12/30 -> 01/02).
 */
export function isDateInSeasonalRange(
  month: number,
  day: number,
  range: SeasonalDateRange
): boolean {
  const cur = mdKey(month, day);
  const start = mdKey(range.startMonth, range.startDay);
  const end = mdKey(range.endMonth, range.endDay);

  if (start <= end) {
    return cur >= start && cur <= end;
  }
  // Cross-year boundary (e.g., Esfand 25 to Farvardin 12, or Dec 30 to Jan 2)
  return cur >= start || cur <= end;
}

export interface ActiveSeasonResult {
  season: SeasonalThemeDefinition | null;
  source: 'event' | 'seasonal-auto' | 'seasonal-manual' | 'none';
  reason?: string;
}

export interface UpcomingSeasonPreview {
  season: SeasonalThemeDefinition;
  daysUntil: number;
  startDate: CanonicalDate;
}

export function resolveActiveSeason(
  canonicalDate: CanonicalDate,
  themeSettings: ThemeSettings,
  events: CalendarEvent[],
  hijriConvention: HijriConvention = 'astronomical',
  hijriOffset: number = 0
): ActiveSeasonResult {
  if (themeSettings.seasonalMode === 'disabled') {
    return { season: null, source: 'none' };
  }

  if (themeSettings.seasonalMode === 'manual') {
    if (!themeSettings.manualSeasonId) return { season: null, source: 'none' };
    const found = SEASONAL_THEME_MAP[themeSettings.manualSeasonId];
    return found
      ? { season: found, source: 'seasonal-manual', reason: `فعال‌سازی دستی: ${found.nameFa}` }
      : { season: null, source: 'none' };
  }

  const disabledSet = new Set(themeSettings.disabledSeasonIds);
  const candidates: Array<{ season: SeasonalThemeDefinition; source: 'event' | 'seasonal-auto'; reason: string; priority: number }> = [];

  // 1. Check user event-based themes (highest natural priority when enabled)
  if (themeSettings.enableEventThemes) {
    for (const ev of events) {
      if (!ev.themeId || !ev.themeAutoActivate) continue;
      const theme = SEASONAL_THEME_MAP[ev.themeId];
      if (!theme) continue;
      const duration = Math.max(0, ev.themeDurationDays ?? 0);
      const distance = Math.abs(diffDays(ev.startDate, canonicalDate));
      const endBound = ev.endDate && ev.endDate >= ev.startDate ? ev.endDate : ev.startDate;
      const insideSpan = canonicalDate >= ev.startDate && canonicalDate <= endBound;
      if (insideSpan || distance <= duration) {
        candidates.push({
          season: theme,
          source: 'event',
          reason: `مرتبط با رویداد «${ev.title}»`,
          priority: 120 + (theme.priority || 0),
        });
      }
    }
  }

  // 2. Check automatic seasonal themes matching their native calendar system
  const eq = getEquivalentDates(canonicalDate, hijriConvention, hijriOffset);
  for (const theme of SEASONAL_THEMES) {
    if (theme.group === 'personal') continue;
    if (disabledSet.has(theme.id)) continue;
    if (!theme.enabledByDefault && !disabledSet.has(`__enable_${theme.id}`)) {
      // Optional themes remain inactive unless manually chosen
      continue;
    }

    const cal = theme.dateRange.calendar;
    const d = cal === 'jalali' ? eq.jalali : cal === 'hijri' ? eq.hijri : eq.gregorian;
    if (isDateInSeasonalRange(d.month, d.day, theme.dateRange)) {
      candidates.push({
        season: theme,
        source: 'seasonal-auto',
        reason: `مناسبت فعال: ${theme.nameFa}`,
        priority: theme.priority,
      });
    }
  }

  if (candidates.length === 0) return { season: null, source: 'none' };
  candidates.sort((a, b) => b.priority - a.priority);
  const winner = candidates[0];
  return {
    season: winner.season,
    source: winner.source,
    reason: winner.reason,
  };
}

/**
 * Finds the next upcoming seasonal theme within the next `daysAhead` days (for subtle preview alerts).
 */
export function getUpcomingSeasonalPreview(
  fromCanonical: CanonicalDate,
  disabledSeasonIds: string[],
  daysAhead: number = 14,
  hijriConvention: HijriConvention = 'astronomical',
  hijriOffset: number = 0
): UpcomingSeasonPreview | null {
  const disabledSet = new Set(disabledSeasonIds);
  const activeNow = new Set<string>();

  const eqToday = getEquivalentDates(fromCanonical, hijriConvention, hijriOffset);
  for (const theme of SEASONAL_THEMES) {
    if (theme.group === 'personal' || disabledSet.has(theme.id) || !theme.enabledByDefault) continue;
    const d =
      theme.dateRange.calendar === 'jalali'
        ? eqToday.jalali
        : theme.dateRange.calendar === 'hijri'
        ? eqToday.hijri
        : eqToday.gregorian;
    if (isDateInSeasonalRange(d.month, d.day, theme.dateRange)) {
      activeNow.add(theme.id);
    }
  }

  for (let i = 1; i <= daysAhead; i++) {
    const probe = addDays(fromCanonical, i);
    const eq = getEquivalentDates(probe, hijriConvention, hijriOffset);
    for (const theme of SEASONAL_THEMES) {
      if (theme.group === 'personal' || disabledSet.has(theme.id) || !theme.enabledByDefault) continue;
      if (activeNow.has(theme.id)) continue;
      const d =
        theme.dateRange.calendar === 'jalali'
          ? eq.jalali
          : theme.dateRange.calendar === 'hijri'
          ? eq.hijri
          : eq.gregorian;
      if (d.month === theme.dateRange.startMonth && d.day === theme.dateRange.startDay) {
        if (i <= theme.previewDaysBefore + 7) {
          return { season: theme, daysUntil: i, startDate: probe };
        }
      }
    }
  }
  return null;
}
