import type {
  CalendarEvent,
  CalendarPreferences,
  CountdownItem,
  FiredReminder,
} from '../../types/calendar';
import type { ThemePreset, ThemeSettings, WidgetSettings } from '../../types/theme';
import { DEFAULT_TIMEZONE, getCanonicalToday } from '../calendar/timezone';
import { addDays, canonicalToJalali, jalaliToCanonical } from '../calendar/jalali';

export const STORAGE_KEYS = {
  events: 'rooz.events.v1',
  countdowns: 'rooz.countdowns.v1',
  preferences: 'rooz.preferences.v1',
  theme: 'rooz.theme.v1',
  widget: 'rooz.widget.v1',
  presets: 'rooz.presets.v1',
  firedReminders: 'rooz.fired_reminders.v1',
  initialized: 'rooz.initialized.v1',
} as const;

export const DEFAULT_PREFERENCES: CalendarPreferences = {
  defaultCalendar: 'jalali',
  secondaryCalendars: ['gregorian', 'hijri'],
  timezone: DEFAULT_TIMEZONE,
  numerals: 'fa',
  hijriConvention: 'astronomical',
  hijriOffset: 0,
  enabledHolidayCategories: {
    official: true,
    national: true,
    religious: true,
    cultural: true,
    international: true,
  },
  compactDensity: false,
  notificationsEnabled: true,
  showWeekNumbers: false,
  closeMainKeepsWidget: true,
  launchAtStartup: false,
  globalShortcut: 'Ctrl+Alt+R',
};

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  baseStyle: 'fluent',
  colorMode: 'light',
  paletteId: 'persian-teal',
  seasonalMode: 'auto',
  manualSeasonId: null,
  disabledSeasonIds: [],
  enableSeasonalDecorations: true,
  enableAnimatedDecorations: false,
  enableEventThemes: true,
  userOverridesBeatSeasonal: true,
  accessibilityHighContrast: false,
  overrides: {
    fontFamily: 'vazirmatn',
    fontSizeScale: 1,
    motionPreset: 'standard',
  },
};

export const DEFAULT_WIDGET_SETTINGS: WidgetSettings = {
  visible: true,
  displayMode: 'mini-calendar',
  themeFollowMode: 'follow-seasonal',
  independentStyle: 'frosted-glass',
  independentMode: 'dark',
  independentPaletteId: 'persian-teal',
  independentOpacity: 0.68,
  independentBlurPx: 20,
  independentRadius: 'lg',
  independentShadow: 'deep',
  independentFontScale: 1,
  enableDecorations: true,
  alwaysOnTop: true,
  position: { x: 28, y: 84 },
  size: { width: 320, height: 390 },
  wallpaperPreview: 'dusk',
};

export function createInitialSeedEvents(): CalendarEvent[] {
  const today = getCanonicalToday(DEFAULT_TIMEZONE);
  const now = new Date().toISOString();
  return [
    {
      id: 'seed_weekly_review',
      title: 'مرور برنامه هفتگی',
      description: 'بررسی کارهای هفته جاری، جلسات و اولویت‌ها.',
      location: 'میز کار',
      notes: 'این رویداد نمونه است و می‌توانید آن را ویرایش یا حذف کنید.',
      startDate: today,
      allDay: false,
      startTime: '10:00',
      endTime: '10:45',
      category: 'work',
      color: '#0f766e',
      recurrence: {
        frequency: 'weekly',
        interval: 1,
        anchorCalendar: 'jalali',
      },
      reminders: [15],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'seed_family_call',
      title: 'تماس و دورهمی خانوادگی',
      description: 'برنامه‌ریزی آخر هفته و دیدار با خانواده.',
      startDate: addDays(today, 2),
      allDay: false,
      startTime: '19:30',
      endTime: '21:00',
      category: 'family',
      color: '#c2410c',
      recurrence: {
        frequency: 'none',
        interval: 1,
        anchorCalendar: 'jalali',
      },
      reminders: [30],
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createInitialSeedCountdowns(): CountdownItem[] {
  const today = getCanonicalToday(DEFAULT_TIMEZONE);
  const j = canonicalToJalali(today);
  const nextNowruzYear = j.month === 1 && j.day === 1 ? j.year : j.year + 1;
  const nextNowruz = jalaliToCanonical(nextNowruzYear, 1, 1);

  const yaldaThisYear = jalaliToCanonical(j.year, 9, 30);
  const nextYalda = yaldaThisYear >= today ? yaldaThisYear : jalaliToCanonical(j.year + 1, 9, 30);

  return [
    {
      id: 'cd_nowruz',
      title: `نوروز ${nextNowruzYear}`,
      targetDate: nextNowruz,
      calendar: 'jalali',
      category: 'occasion',
      color: '#15803d',
      notes: 'آغاز سال نو هجری شمسی',
      repeatYearly: true,
    },
    {
      id: 'cd_yalda',
      title: 'شب یلدا',
      targetDate: nextYalda,
      calendar: 'jalali',
      category: 'occasion',
      color: '#9f1239',
      notes: 'بلندترین شب سال',
      repeatYearly: true,
    },
  ];
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const localRepository = {
  loadEvents(): CalendarEvent[] {
    if (!localStorage.getItem(STORAGE_KEYS.initialized)) {
      const seed = createInitialSeedEvents();
      safeWriteJson(STORAGE_KEYS.events, seed);
      safeWriteJson(STORAGE_KEYS.countdowns, createInitialSeedCountdowns());
      localStorage.setItem(STORAGE_KEYS.initialized, '1');
      return seed;
    }
    return safeReadJson<CalendarEvent[]>(STORAGE_KEYS.events, []);
  },
  saveEvents(events: CalendarEvent[]): void {
    safeWriteJson(STORAGE_KEYS.events, events);
  },

  loadCountdowns(): CountdownItem[] {
    return safeReadJson<CountdownItem[]>(STORAGE_KEYS.countdowns, createInitialSeedCountdowns());
  },
  saveCountdowns(items: CountdownItem[]): void {
    safeWriteJson(STORAGE_KEYS.countdowns, items);
  },

  loadPreferences(): CalendarPreferences {
    const saved = safeReadJson<Partial<CalendarPreferences>>(STORAGE_KEYS.preferences, {});
    return {
      ...DEFAULT_PREFERENCES,
      ...saved,
      enabledHolidayCategories: {
        ...DEFAULT_PREFERENCES.enabledHolidayCategories,
        ...(saved.enabledHolidayCategories ?? {}),
      },
    };
  },
  savePreferences(prefs: CalendarPreferences): void {
    safeWriteJson(STORAGE_KEYS.preferences, prefs);
  },

  loadThemeSettings(): ThemeSettings {
    const saved = safeReadJson<Partial<ThemeSettings>>(STORAGE_KEYS.theme, {});
    return {
      ...DEFAULT_THEME_SETTINGS,
      ...saved,
      overrides: {
        ...DEFAULT_THEME_SETTINGS.overrides,
        ...(saved.overrides ?? {}),
      },
    };
  },
  saveThemeSettings(settings: ThemeSettings): void {
    safeWriteJson(STORAGE_KEYS.theme, settings);
  },

  loadWidgetSettings(): WidgetSettings {
    const saved = safeReadJson<Partial<WidgetSettings>>(STORAGE_KEYS.widget, {});
    return {
      ...DEFAULT_WIDGET_SETTINGS,
      ...saved,
      position: { ...DEFAULT_WIDGET_SETTINGS.position, ...(saved.position ?? {}) },
      size: { ...DEFAULT_WIDGET_SETTINGS.size, ...(saved.size ?? {}) },
    };
  },
  saveWidgetSettings(settings: WidgetSettings): void {
    safeWriteJson(STORAGE_KEYS.widget, settings);
  },

  loadCustomPresets(): ThemePreset[] {
    return safeReadJson<ThemePreset[]>(STORAGE_KEYS.presets, []);
  },
  saveCustomPresets(presets: ThemePreset[]): void {
    safeWriteJson(STORAGE_KEYS.presets, presets);
  },

  loadFiredReminders(): FiredReminder[] {
    return safeReadJson<FiredReminder[]>(STORAGE_KEYS.firedReminders, []);
  },
  saveFiredReminders(items: FiredReminder[]): void {
    // Keep only most recent 250 entries to stay lightweight
    safeWriteJson(STORAGE_KEYS.firedReminders, items.slice(-250));
  },
};
