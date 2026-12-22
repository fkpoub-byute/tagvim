/**
 * Canonical date string in ISO format: YYYY-MM-DD (Gregorian calendar day).
 * All internal storage, event matching, and recurrence anchors reference this canonical key.
 */
export type CanonicalDate = string;

export type CalendarSystem = 'jalali' | 'gregorian' | 'hijri';

export type CalendarViewMode = 'month' | 'week' | 'day' | 'agenda';

export type NumeralSystem = 'fa' | 'latn';

export type HijriConvention = 'civil' | 'astronomical';

export type HolidayCategory =
  | 'official'
  | 'national'
  | 'religious'
  | 'cultural'
  | 'international';

export type VerificationStatus = 'verified' | 'calculated' | 'community';

export interface SimpleDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export interface EquivalentDates {
  canonical: CanonicalDate;
  jalali: SimpleDate;
  gregorian: SimpleDate;
  hijri: SimpleDate;
  hijriStatus: VerificationStatus;
  /** 0 = Saturday, 1 = Sunday, ..., 6 = Friday */
  weekdayIndex: number;
  /** 0 = Sunday, 1 = Monday, ..., 6 = Saturday (JS Date standard) */
  jsWeekday: number;
}

export interface HolidayRecord {
  id: string;
  title: string;
  /** Calendar system in which this rule is natively defined */
  calendar: CalendarSystem;
  month: number;
  day: number;
  /** Optional explicit year for non-recurring or verified lunar entries */
  year?: number;
  category: HolidayCategory;
  isOfficialHoliday: boolean;
  description: string;
  source: string;
  verification: VerificationStatus;
}

export interface ResolvedHoliday extends HolidayRecord {
  canonicalDate: CanonicalDate;
}

export type EventCategory =
  | 'personal'
  | 'work'
  | 'family'
  | 'health'
  | 'study'
  | 'celebration'
  | 'travel'
  | 'reminder';

export type RecurrenceFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';

export interface RecurrenceRule {
  frequency: RecurrenceFrequency;
  interval: number; // e.g., every 2 weeks
  /** Optional end date (inclusive, canonical YYYY-MM-DD) */
  until?: CanonicalDate;
  /** Maximum number of occurrences */
  count?: number;
  /** Calendar system used to advance monthly/yearly recurrence */
  anchorCalendar: CalendarSystem;
  /** Canonical dates skipped ("this occurrence only" deletion) */
  exceptions?: CanonicalDate[];
}

export type ReminderOffset =
  | 0
  | 5
  | 15
  | 30
  | 60
  | 1440
  | number; // custom minutes before start

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  location?: string;
  notes?: string;
  /** Canonical YYYY-MM-DD start date */
  startDate: CanonicalDate;
  /** Optional end date for multi-day events */
  endDate?: CanonicalDate;
  allDay: boolean;
  /** HH:mm 24-hour format */
  startTime?: string;
  endTime?: string;
  category: EventCategory;
  color: string;
  recurrence: RecurrenceRule;
  reminders: ReminderOffset[];
  /** Optional seasonal/custom theme id activated during this event */
  themeId?: string;
  /** Days before/after event to activate its theme */
  themeDurationDays?: number;
  themeAutoActivate?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EventOccurrence {
  event: CalendarEvent;
  date: CanonicalDate;
  occurrenceKey: string; // `${event.id}::${date}`
  isRecurringInstance: boolean;
}

export type RecurrenceEditScope = 'this' | 'future' | 'all';

export interface CountdownItem {
  id: string;
  title: string;
  targetDate: CanonicalDate;
  calendar: CalendarSystem;
  category: 'birthday' | 'exam' | 'trip' | 'anniversary' | 'milestone' | 'occasion';
  color: string;
  notes?: string;
  repeatYearly?: boolean;
}

export interface FiredReminder {
  key: string; // `${eventId}::${date}::${offset}`
  firedAt: string;
}

export interface CalendarPreferences {
  defaultCalendar: CalendarSystem;
  secondaryCalendars: CalendarSystem[];
  timezone: string;
  numerals: NumeralSystem;
  hijriConvention: HijriConvention;
  hijriOffset: -2 | -1 | 0 | 1 | 2;
  enabledHolidayCategories: Record<HolidayCategory, boolean>;
  compactDensity: boolean;
  notificationsEnabled: boolean;
  showWeekNumbers: boolean;
  /** Desktop/Tauri behavior preferences */
  closeMainKeepsWidget: boolean;
  launchAtStartup: boolean;
  globalShortcut: string;
}

export interface AppBackupPayload {
  schemaVersion: number;
  app: 'ROOZ';
  exportedAt: string;
  events: CalendarEvent[];
  countdowns: CountdownItem[];
  preferences: CalendarPreferences;
  themeSettings: import('./theme').ThemeSettings;
  widgetSettings: import('./theme').WidgetSettings;
  customPresets: import('./theme').ThemePreset[];
}
