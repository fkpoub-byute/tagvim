import assert from 'node:assert/strict';
import {
  addDays,
  buildJalaliMonthGrid,
  canonicalToJalali,
  diffDays,
  getCanonicalWeekday,
  getJalaliMonthLength,
  getNowruzDate,
  isLeapJalali,
  isValidJalali,
  jalaliToCanonical,
} from '../core/calendar/jalali';
import { canonicalToHijri, hijriToCanonical } from '../core/calendar/hijri';
import { normalizePersianText } from '../core/calendar/format';
import { getCanonicalToday } from '../core/calendar/timezone';
import {
  deleteEventWithScope,
  expandEventsInRange,
  updateEventWithScope,
} from '../core/events/eventService';
import { searchEventsAndHolidays } from '../core/events/search';
import { HOLIDAY_RECORDS } from '../data/holidays/iranHolidays';
import { isDateInSeasonalRange, resolveActiveSeason } from '../core/seasonal-engine/scheduler';
import { composeTheme, composeWidgetTheme } from '../core/theme-engine/composeTheme';
import {
  DEFAULT_THEME_SETTINGS,
  DEFAULT_WIDGET_SETTINGS,
} from '../core/storage/repository';
import { validateBackupJson } from '../core/storage/backup';
import type { CalendarEvent } from '../types/calendar';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL  ${name}:`, err);
  }
}

// 1. Calendar Conversion & Leap Year Tests
test('Nowruz 1403 equals 2024-03-20', () => {
  assert.equal(getNowruzDate(1403), '2024-03-20');
  assert.deepEqual(canonicalToJalali('2024-03-20'), { year: 1403, month: 1, day: 1 });
});

test('Nowruz 1404 equals 2025-03-21 (after leap year 1403)', () => {
  assert.equal(isLeapJalali(1403), true);
  assert.equal(getJalaliMonthLength(1403, 12), 30);
  assert.equal(isValidJalali(1403, 12, 30), true);
  assert.equal(getNowruzDate(1404), '2025-03-21');
});

test('Non-leap year 1404 has 29 days in Esfand', () => {
  assert.equal(isLeapJalali(1404), false);
  assert.equal(getJalaliMonthLength(1404, 12), 29);
  assert.equal(isValidJalali(1404, 12, 30), false);
});

test('Round-trip Jalali <-> Canonical across 400 days', () => {
  const start = '2024-01-01';
  for (let i = 0; i < 400; i++) {
    const c = addDays(start, i);
    const j = canonicalToJalali(c);
    assert.equal(jalaliToCanonical(j.year, j.month, j.day), c);
  }
});

test('Saturday-first month grid alignment', () => {
  const grid = buildJalaliMonthGrid(1405, 1);
  assert.equal(grid.length % 7, 0);
  assert.equal(getCanonicalWeekday(grid[0]).persianWeekday, 0); // Saturday
  assert.equal(getCanonicalWeekday(grid[6]).persianWeekday, 6); // Friday
});

test('Islamic Hijri conversion flags calculated status and round-trips civil', () => {
  const res = canonicalToHijri('2026-03-20', 'civil', 0);
  assert.equal(res.status, 'calculated');
  const back = hijriToCanonical(res.date.year, res.date.month, res.date.day, 'civil', 0);
  assert.equal(back, '2026-03-20');
});

test('Timezone-aware canonical date generation works for Asia/Tehran', () => {
  const d = getCanonicalToday('Asia/Tehran', new Date('2026-03-20T22:00:00Z'));
  // 22:00 UTC on March 20 is 01:30 IRST on March 21 in Tehran!
  assert.equal(d, '2026-03-21');
});

// 2. Events CRUD, Recurrence, Leap-year Clamping & Search Tests
const baseEvent: CalendarEvent = {
  id: 'e1',
  title: 'یادآور سالانه کبیسه',
  startDate: jalaliToCanonical(1403, 12, 30), // Esfand 30 in leap year 1403
  allDay: true,
  category: 'personal',
  color: '#0f766e',
  recurrence: {
    frequency: 'yearly',
    interval: 1,
    anchorCalendar: 'jalali',
  },
  reminders: [15],
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

test('Yearly Jalali recurrence clamps Esfand 30 to Esfand 29 in non-leap year', () => {
  const occs = expandEventsInRange([baseEvent], '2025-01-01', '2026-04-01');
  assert.equal(occs.length, 2);
  assert.deepEqual(canonicalToJalali(occs[1].date), { year: 1404, month: 12, day: 29 });
});

test('Delete single occurrence keeps rest of series', () => {
  const weekly: CalendarEvent = {
    ...baseEvent,
    id: 'w1',
    startDate: '2026-04-04',
    recurrence: { frequency: 'weekly', interval: 1, anchorCalendar: 'jalali' },
  };
  const next = deleteEventWithScope([weekly], 'w1', '2026-04-11', 'this');
  const occs = expandEventsInRange(next, '2026-04-01', '2026-04-20');
  assert.deepEqual(
    occs.map((o) => o.date),
    ['2026-04-04', '2026-04-18']
  );
});

test('Update future occurrence splits series cleanly', () => {
  const weekly: CalendarEvent = {
    ...baseEvent,
    id: 'w2',
    startDate: '2026-04-04',
    recurrence: { frequency: 'weekly', interval: 1, anchorCalendar: 'jalali' },
  };
  const updated = updateEventWithScope(
    [weekly],
    'w2',
    '2026-04-18',
    { ...weekly, title: 'عنوان جدید' },
    'future'
  );
  assert.equal(updated.length, 2);
  const occs = expandEventsInRange(updated, '2026-04-01', '2026-04-26');
  assert.equal(occs.find((o) => o.date === '2026-04-11')?.event.title, 'یادآور سالانه کبیسه');
  assert.equal(occs.find((o) => o.date === '2026-04-18')?.event.title, 'عنوان جدید');
});

test('Persian/Arabic text and numeral normalization in search', () => {
  assert.equal(normalizePersianText('كلاس ۱۲۳'), 'کلاس 123');
  const found = searchEventsAndHolidays('نوروز', [], HOLIDAY_RECORDS);
  assert.ok(found.holidays.some((h) => h.id === 'ir-nowruz-1'));
});

// 3. Seasonal Theme Scheduler & Composition Priority Tests
test('Cross-year seasonal range matching (Nowruz & New Year)', () => {
  const nowruzRange = { calendar: 'jalali' as const, startMonth: 12, startDay: 25, endMonth: 1, endDay: 12 };
  assert.equal(isDateInSeasonalRange(12, 29, nowruzRange), true);
  assert.equal(isDateInSeasonalRange(1, 5, nowruzRange), true);
  assert.equal(isDateInSeasonalRange(2, 1, nowruzRange), false);
});

test('Yalda activates automatically on 30 Azar', () => {
  const yaldaDate = jalaliToCanonical(1405, 9, 30);
  const res = resolveActiveSeason(yaldaDate, DEFAULT_THEME_SETTINGS, []);
  assert.equal(res.season?.id, 'yalda');
});

test('Christmas activates automatically on Dec 25 while preserving Frosted Glass base style', () => {
  const settings = { ...DEFAULT_THEME_SETTINGS, baseStyle: 'frosted-glass' as const };
  const resolved = composeTheme(settings, '2026-12-25', []);
  assert.equal(resolved.styleId, 'frosted-glass');
  assert.equal(resolved.activeSeason?.id, 'christmas');
});

test('Accessibility high contrast overrides decorative styles & seasons', () => {
  const settings = {
    ...DEFAULT_THEME_SETTINGS,
    baseStyle: 'glassmorphism' as const,
    accessibilityHighContrast: true,
  };
  const resolved = composeTheme(settings, '2026-12-25', []);
  assert.equal(resolved.styleId, 'high-contrast');
  assert.equal(resolved.activeSeason, null);
  assert.equal(resolved.decoration, 'none');
});

test('Widget follow-seasonal mode keeps independent widget style while reflecting active season', () => {
  const appResolved = composeTheme(DEFAULT_THEME_SETTINGS, '2026-12-25', []);
  const widgetTheme = composeWidgetTheme(
    { ...DEFAULT_WIDGET_SETTINGS, themeFollowMode: 'follow-seasonal', independentStyle: 'aurora' },
    DEFAULT_THEME_SETTINGS,
    appResolved,
    '2026-12-25',
    []
  );
  assert.equal(widgetTheme.styleId, 'aurora');
  assert.equal(widgetTheme.activeSeason?.id, 'christmas');
});

// 4. Backup Validation & Date Diff
test('Backup JSON validator rejects invalid payloads safely', () => {
  assert.equal(validateBackupJson('not json').valid, false);
  assert.equal(validateBackupJson('{"app":"OTHER","events":[]}').valid, false);
  assert.equal(validateBackupJson('{"app":"ROOZ","events":[{"id":"1","title":"t","startDate":"2026-01-01"}]}').valid, true);
  assert.equal(diffDays('2026-03-20', '2026-03-25'), 5);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
