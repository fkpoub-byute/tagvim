/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AppBackupPayload,
  CalendarEvent,
  CalendarPreferences,
  CalendarSystem,
  CalendarViewMode,
  CanonicalDate,
  CountdownItem,
  EventOccurrence,
  FiredReminder,
  RecurrenceEditScope,
} from './types/calendar';
import type { ThemePreset, ThemeSettings, WidgetSettings } from './types/theme';
import {
  addDays,
  addGregorianMonths,
  addJalaliMonths,
  canonicalToJalali,
  jalaliToCanonical,
  parseCanonicalDate,
  toCanonicalDate,
} from './core/calendar/jalali';
import { addHijriMonths, canonicalToHijri, hijriToCanonical } from './core/calendar/hijri';
import { getMonthLabel } from './core/calendar/converter';
import { formatNumber } from './core/calendar/format';
import { getCanonicalToday } from './core/calendar/timezone';
import { getHolidaysForDate } from './core/holidays/holidayEngine';
import {
  createEventId,
  deleteEventWithScope,
  duplicateEvent,
  expandEventsInRange,
  groupOccurrencesByDate,
  updateEventWithScope,
} from './core/events/eventService';
import {
  collectDueReminders,
  triggerBrowserNotification,
} from './core/notifications/reminderService';
import {
  applyResolvedThemeToRoot,
  composeTheme,
  composeWidgetTheme,
} from './core/theme-engine/composeTheme';
import { getUpcomingSeasonalPreview } from './core/seasonal-engine/scheduler';
import { localRepository } from './core/storage/repository';
import {
  getWindowRole,
  publishBridgeMessage,
  subscribeBridgeMessages,
} from './services/windowBridge';
import { Sidebar, type AppSection } from './components/Sidebar';
import { Header } from './components/Header';
import { DayDetailDrawer } from './components/DayDetailDrawer';
import { EventModal } from './components/EventModal';
import { MonthView } from './features/calendar/MonthView';
import { WeekView } from './features/calendar/WeekView';
import { DayView } from './features/calendar/DayView';
import { AgendaView } from './features/calendar/AgendaView';
import { ThemeStudioView } from './features/theme-studio/ThemeStudioView';
import { SeasonalThemesView } from './features/seasonal-themes/SeasonalThemesView';
import { DateConverterView } from './features/date-converter/DateConverterView';
import { CountdownView } from './features/countdown/CountdownView';
import { SearchView } from './features/search/SearchView';
import { WidgetStudioView } from './features/desktop-widget/WidgetStudioView';
import { FloatingWidget } from './features/desktop-widget/FloatingWidget';
import { SettingsView } from './features/settings/SettingsView';

interface ToastItem {
  id: string;
  text: string;
}

export default function App() {
  const windowRole = useMemo(() => getWindowRole(), []);

  // Persistent local state
  const [preferences, setPreferences] = useState<CalendarPreferences>(() =>
    localRepository.loadPreferences()
  );
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(() =>
    localRepository.loadThemeSettings()
  );
  const [widgetSettings, setWidgetSettings] = useState<WidgetSettings>(() =>
    localRepository.loadWidgetSettings()
  );
  const [events, setEvents] = useState<CalendarEvent[]>(() =>
    localRepository.loadEvents()
  );
  const [countdowns, setCountdowns] = useState<CountdownItem[]>(() =>
    localRepository.loadCountdowns()
  );
  const [customPresets, setCustomPresets] = useState<ThemePreset[]>(() =>
    localRepository.loadCustomPresets()
  );
  const [firedReminders, setFiredReminders] = useState<FiredReminder[]>(() =>
    localRepository.loadFiredReminders()
  );

  const todayCanonical = useMemo(
    () => getCanonicalToday(preferences.timezone),
    [preferences.timezone]
  );

  const [activeSection, setActiveSection] = useState<AppSection>('calendar');
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystem>(
    preferences.defaultCalendar
  );
  const [selectedDate, setSelectedDate] = useState<CanonicalDate>(todayCanonical);

  const initialPeriod = useMemo(() => {
    if (calendarSystem === 'jalali') {
      const j = canonicalToJalali(todayCanonical);
      return { year: j.year, month: j.month };
    }
    if (calendarSystem === 'hijri') {
      const h = canonicalToHijri(
        todayCanonical,
        preferences.hijriConvention,
        preferences.hijriOffset
      ).date;
      return { year: h.year, month: h.month };
    }
    const g = parseCanonicalDate(todayCanonical);
    return { year: g.year, month: g.month };
  }, [calendarSystem, todayCanonical, preferences.hijriConvention, preferences.hijriOffset]);

  const [viewYear, setViewYear] = useState(initialPeriod.year);
  const [viewMonth, setViewMonth] = useState(initialPeriod.month);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit' | 'quick';
    event?: CalendarEvent;
    occurrenceDate?: CanonicalDate;
    initialDate: CanonicalDate;
  }>({ open: false, mode: 'create', initialDate: todayCanonical });

  const [deleteTarget, setDeleteTarget] = useState<EventOccurrence | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dismissedUpcoming, setDismissedUpcoming] = useState(false);

  const notify = useCallback((text: string) => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Persist changes locally + broadcast to sibling window (widget <-> main)
  useEffect(() => {
    localRepository.savePreferences(preferences);
    publishBridgeMessage('SYNC_STATE', { preferences });
  }, [preferences]);

  useEffect(() => {
    localRepository.saveThemeSettings(themeSettings);
    publishBridgeMessage('SYNC_STATE', { themeSettings });
  }, [themeSettings]);

  useEffect(() => {
    localRepository.saveWidgetSettings(widgetSettings);
    publishBridgeMessage('SYNC_STATE', { widgetSettings });
  }, [widgetSettings]);

  useEffect(() => {
    localRepository.saveEvents(events);
    publishBridgeMessage('SYNC_STATE', { events });
  }, [events]);

  useEffect(() => {
    localRepository.saveCountdowns(countdowns);
  }, [countdowns]);

  useEffect(() => {
    localRepository.saveCustomPresets(customPresets);
  }, [customPresets]);

  useEffect(() => {
    localRepository.saveFiredReminders(firedReminders);
  }, [firedReminders]);

  // Receive live cross-window updates via BroadcastChannel
  useEffect(() => {
    return subscribeBridgeMessages((msg) => {
      if (msg.type === 'SYNC_STATE' && msg.payload && typeof msg.payload === 'object') {
        const p = msg.payload as Partial<{
          events: CalendarEvent[];
          themeSettings: ThemeSettings;
          widgetSettings: WidgetSettings;
          preferences: CalendarPreferences;
        }>;
        if (p.events) setEvents(p.events);
        if (p.themeSettings) setThemeSettings(p.themeSettings);
        if (p.widgetSettings) setWidgetSettings(p.widgetSettings);
        if (p.preferences) setPreferences(p.preferences);
      } else if (msg.type === 'OPEN_QUICK_ADD') {
        const date = typeof msg.payload === 'string' ? msg.payload : todayCanonical;
        setModalState({ open: true, mode: 'quick', initialDate: date });
      }
    });
  }, [todayCanonical]);

  // Resolve Theme Engine layers
  const resolvedTheme = useMemo(
    () =>
      composeTheme(
        themeSettings,
        todayCanonical,
        events,
        preferences.hijriConvention,
        preferences.hijriOffset
      ),
    [themeSettings, todayCanonical, events, preferences.hijriConvention, preferences.hijriOffset]
  );

  const widgetResolvedTheme = useMemo(
    () =>
      composeWidgetTheme(
        widgetSettings,
        themeSettings,
        resolvedTheme,
        todayCanonical,
        events,
        preferences.hijriConvention,
        preferences.hijriOffset
      ),
    [
      widgetSettings,
      themeSettings,
      resolvedTheme,
      todayCanonical,
      events,
      preferences.hijriConvention,
      preferences.hijriOffset,
    ]
  );

  useEffect(() => {
    applyResolvedThemeToRoot(windowRole === 'widget' ? widgetResolvedTheme : resolvedTheme);
  }, [resolvedTheme, widgetResolvedTheme, windowRole]);

  // Upcoming seasonal notification preview
  const upcomingSeason = useMemo(() => {
    if (themeSettings.seasonalMode !== 'auto' || resolvedTheme.activeSeason) return null;
    return getUpcomingSeasonalPreview(
      todayCanonical,
      themeSettings.disabledSeasonIds,
      7,
      preferences.hijriConvention,
      preferences.hijriOffset
    );
  }, [
    themeSettings.seasonalMode,
    themeSettings.disabledSeasonIds,
    resolvedTheme.activeSeason,
    todayCanonical,
    preferences.hijriConvention,
    preferences.hijriOffset,
  ]);

  // Lightweight reminder processor (runs on mount & once per minute — no heavy polling)
  useEffect(() => {
    if (!preferences.notificationsEnabled || windowRole === 'widget') return;

    const checkReminders = () => {
      const due = collectDueReminders(
        events,
        firedReminders,
        todayCanonical,
        Date.now(),
        preferences.numerals
      );
      if (due.length === 0) return;
      const nowIso = new Date().toISOString();
      const newFired: FiredReminder[] = due.map((d) => ({ key: d.key, firedAt: nowIso }));
      setFiredReminders((prev) => [...prev, ...newFired]);
      for (const item of due.slice(0, 3)) {
        notify(`${item.title} — ${item.body}`);
        triggerBrowserNotification(item.title, item.body);
      }
    };

    checkReminders();
    const timer = window.setInterval(checkReminders, 60000);
    return () => window.clearInterval(timer);
  }, [events, firedReminders, todayCanonical, preferences.notificationsEnabled, preferences.numerals, notify, windowRole]);

  // Global Quick Add shortcut: Ctrl + N
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setModalState({ open: true, mode: 'quick', initialDate: selectedDate });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDate]);

  // Sync displayed period when switching calendar system
  const handleChangeCalendarSystem = (cal: CalendarSystem) => {
    setCalendarSystem(cal);
    if (cal === 'jalali') {
      const j = canonicalToJalali(selectedDate);
      setViewYear(j.year);
      setViewMonth(j.month);
    } else if (cal === 'hijri') {
      const h = canonicalToHijri(selectedDate, preferences.hijriConvention, preferences.hijriOffset).date;
      setViewYear(h.year);
      setViewMonth(h.month);
    } else {
      const g = parseCanonicalDate(selectedDate);
      setViewYear(g.year);
      setViewMonth(g.month);
    }
  };

  const handleSelectDate = (canonical: CanonicalDate) => {
    setSelectedDate(canonical);
    if (calendarSystem === 'jalali') {
      const j = canonicalToJalali(canonical);
      setViewYear(j.year);
      setViewMonth(j.month);
    } else if (calendarSystem === 'hijri') {
      const h = canonicalToHijri(canonical, preferences.hijriConvention, preferences.hijriOffset).date;
      setViewYear(h.year);
      setViewMonth(h.month);
    } else {
      const g = parseCanonicalDate(canonical);
      setViewYear(g.year);
      setViewMonth(g.month);
    }
  };

  const handleNavigatePeriod = (delta: number) => {
    if (viewMode === 'day') {
      handleSelectDate(addDays(selectedDate, delta));
      return;
    }
    if (viewMode === 'week') {
      handleSelectDate(addDays(selectedDate, delta * 7));
      return;
    }
    if (calendarSystem === 'jalali') {
      const next = addJalaliMonths(viewYear, viewMonth, delta);
      setViewYear(next.year);
      setViewMonth(next.month);
      setSelectedDate(jalaliToCanonical(next.year, next.month, 1));
    } else if (calendarSystem === 'hijri') {
      const next = addHijriMonths(viewYear, viewMonth, delta);
      setViewYear(next.year);
      setViewMonth(next.month);
      setSelectedDate(
        hijriToCanonical(next.year, next.month, 1, preferences.hijriConvention, preferences.hijriOffset)
      );
    } else {
      const next = addGregorianMonths(viewYear, viewMonth, delta);
      setViewYear(next.year);
      setViewMonth(next.month);
      setSelectedDate(toCanonicalDate(next.year, next.month, 1));
    }
  };

  // Expand occurrences across visible window (generous buffer for smooth week/month/agenda rendering)
  const visibleOccurrences = useMemo(() => {
    const start = addDays(selectedDate, -45);
    const end = addDays(selectedDate, 60);
    return expandEventsInRange(events, start, end);
  }, [events, selectedDate]);

  const occurrencesByDate = useMemo(
    () => groupOccurrencesByDate(visibleOccurrences),
    [visibleOccurrences]
  );

  const selectedDayHolidays = useMemo(
    () =>
      getHolidaysForDate(
        selectedDate,
        preferences.enabledHolidayCategories,
        preferences.hijriConvention,
        preferences.hijriOffset
      ),
    [selectedDate, preferences]
  );

  const selectedDayEvents = occurrencesByDate[selectedDate] ?? [];

  const handleSaveEvent = (
    data: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>,
    scope: RecurrenceEditScope = 'all'
  ) => {
    if (modalState.mode === 'edit' && modalState.event) {
      setEvents((prev) =>
        updateEventWithScope(
          prev,
          modalState.event!.id,
          modalState.occurrenceDate ?? modalState.event!.startDate,
          data,
          scope
        )
      );
      notify('رویداد با موفقیت ویرایش شد.');
    } else {
      const now = new Date().toISOString();
      const created: CalendarEvent = {
        ...data,
        id: createEventId(),
        createdAt: now,
        updatedAt: now,
      };
      setEvents((prev) => [...prev, created]);
      notify('رویداد جدید ذخیره شد.');
    }
  };

  const handleDeleteRequest = (occ: EventOccurrence) => {
    if (occ.event.recurrence.frequency === 'none') {
      setEvents((prev) => prev.filter((e) => e.id !== occ.event.id));
      notify('رویداد حذف شد.');
    } else {
      setDeleteTarget(occ);
    }
  };

  const handleConfirmDeleteScope = (scope: RecurrenceEditScope) => {
    if (!deleteTarget) return;
    setEvents((prev) =>
      deleteEventWithScope(prev, deleteTarget.event.id, deleteTarget.date, scope)
    );
    setDeleteTarget(null);
    notify('حذف رویداد انجام شد.');
  };

  const handleRestoreBackup = (payload: AppBackupPayload) => {
    setEvents(payload.events);
    if (payload.countdowns) setCountdowns(payload.countdowns);
    if (payload.preferences) setPreferences(payload.preferences);
    if (payload.themeSettings) setThemeSettings(payload.themeSettings);
    if (payload.widgetSettings) setWidgetSettings(payload.widgetSettings);
    if (payload.customPresets) setCustomPresets(payload.customPresets);
  };

  // Standalone native widget window (`?window=widget`)
  if (windowRole === 'widget') {
    return (
      <div className={`rz-widget-standalone-canvas rz-wallpaper-${widgetSettings.wallpaperPreview}`}>
        <FloatingWidget
          widgetSettings={widgetSettings}
          onUpdateWidget={setWidgetSettings}
          resolvedTheme={widgetResolvedTheme}
          todayCanonical={todayCanonical}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          events={events}
          preferences={preferences}
          onOpenQuickAdd={(date) => publishBridgeMessage('OPEN_QUICK_ADD', date)}
          variant="standalone"
        />
      </div>
    );
  }

  const headerTitle = `${getMonthLabel(viewMonth, calendarSystem)} ${formatNumber(
    viewYear,
    preferences.numerals
  )}`;

  return (
    <div className={`rz-app-shell ${preferences.compactDensity ? 'is-compact' : ''}`}>
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        selectedDate={selectedDate}
        todayCanonical={todayCanonical}
        onSelectDate={handleSelectDate}
        events={events}
        preferences={preferences}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeSeasonName={resolvedTheme.activeSeason?.nameFa}
      />

      <main className="rz-main">
        <Header
          activeSection={activeSection}
          title={headerTitle}
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
          calendarSystem={calendarSystem}
          onChangeCalendarSystem={handleChangeCalendarSystem}
          onNavigatePeriod={handleNavigatePeriod}
          onGoToday={() => handleSelectDate(todayCanonical)}
          onOpenQuickAdd={() =>
            setModalState({ open: true, mode: 'quick', initialDate: selectedDate })
          }
          onOpenSearch={() => setActiveSection('search')}
          widgetVisible={widgetSettings.visible}
          onToggleWidget={() =>
            setWidgetSettings((prev) => ({ ...prev, visible: !prev.visible }))
          }
          effectiveMode={resolvedTheme.effectiveMode}
          onToggleColorMode={() =>
            setThemeSettings((prev) => ({
              ...prev,
              colorMode: resolvedTheme.effectiveMode === 'dark' ? 'light' : 'dark',
            }))
          }
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        {/* Optional subtle seasonal banner / upcoming preview */}
        {activeSection === 'calendar' && resolvedTheme.activeSeason && (
          <div className="rz-season-strip">
            <div className="rz-meta-line" style={{ color: 'var(--rz-text)' }}>
              <strong style={{ color: 'var(--rz-accent)' }}>
                {resolvedTheme.activeSeason.nameFa}
              </strong>
              <span aria-hidden="true">·</span>
              <span>{resolvedTheme.activeSeason.greetingFa}</span>
            </div>
            <button
              type="button"
              className="rz-btn"
              style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.75rem' }}
              onClick={() => setActiveSection('seasonal')}
            >
              مدیریت تم فصلی
            </button>
          </div>
        )}

        {activeSection === 'calendar' && !resolvedTheme.activeSeason && upcomingSeason && !dismissedUpcoming && (
          <div className="rz-season-strip">
            <div className="rz-meta-line" style={{ color: 'var(--rz-text)' }}>
              <span>
                نزدیک شدن مناسبت <strong>{upcomingSeason.season.nameFa}</strong> (
                {formatNumber(upcomingSeason.daysUntil, preferences.numerals)} روز مانده)
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="rz-btn rz-btn-primary"
                style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.75rem' }}
                onClick={() =>
                  setThemeSettings((prev) => ({
                    ...prev,
                    seasonalMode: 'manual',
                    manualSeasonId: upcomingSeason.season.id,
                  }))
                }
              >
                پیش‌نمایش تم
              </button>
              <button
                type="button"
                className="rz-widget-icon-btn"
                onClick={() => setDismissedUpcoming(true)}
                aria-label="بستن اعلان مناسبت"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Active View Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection === 'calendar' ? `cal-${viewMode}` : activeSection}
            initial={resolvedTheme.motionDurationMs > 0 ? { opacity: 0, y: 6 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={resolvedTheme.motionDurationMs > 0 ? { opacity: 0, y: -4 } : undefined}
            transition={{ duration: resolvedTheme.motionDurationMs / 1000 }}
          >
            {activeSection === 'calendar' && (
              <div className="rz-calendar-workspace">
                <div>
                  {viewMode === 'month' && (
                    <MonthView
                      calendarSystem={calendarSystem}
                      viewYear={viewYear}
                      viewMonth={viewMonth}
                      todayCanonical={todayCanonical}
                      selectedDate={selectedDate}
                      occurrencesByDate={occurrencesByDate}
                      preferences={preferences}
                      decoration={resolvedTheme.decoration}
                      animateDecoration={resolvedTheme.animateDecoration}
                      onSelectDate={handleSelectDate}
                      onDoubleClickDate={(date) =>
                        setModalState({ open: true, mode: 'create', initialDate: date })
                      }
                    />
                  )}
                  {viewMode === 'week' && (
                    <WeekView
                      calendarSystem={calendarSystem}
                      selectedDate={selectedDate}
                      todayCanonical={todayCanonical}
                      occurrencesByDate={occurrencesByDate}
                      preferences={preferences}
                      onSelectDate={handleSelectDate}
                      onEditOccurrence={(occ) =>
                        setModalState({
                          open: true,
                          mode: 'edit',
                          event: occ.event,
                          occurrenceDate: occ.date,
                          initialDate: occ.date,
                        })
                      }
                    />
                  )}
                  {viewMode === 'day' && (
                    <DayView
                      selectedDate={selectedDate}
                      todayCanonical={todayCanonical}
                      holidays={selectedDayHolidays}
                      occurrences={selectedDayEvents}
                      preferences={preferences}
                      onShiftDay={(delta) => handleSelectDate(addDays(selectedDate, delta))}
                      onEditOccurrence={(occ) =>
                        setModalState({
                          open: true,
                          mode: 'edit',
                          event: occ.event,
                          occurrenceDate: occ.date,
                          initialDate: occ.date,
                        })
                      }
                    />
                  )}
                  {viewMode === 'agenda' && (
                    <AgendaView
                      todayCanonical={todayCanonical}
                      occurrences={visibleOccurrences}
                      preferences={preferences}
                      onSelectDate={(d) => {
                        handleSelectDate(d);
                        setViewMode('day');
                      }}
                      onEditOccurrence={(occ) =>
                        setModalState({
                          open: true,
                          mode: 'edit',
                          event: occ.event,
                          occurrenceDate: occ.date,
                          initialDate: occ.date,
                        })
                      }
                    />
                  )}
                </div>

                <DayDetailDrawer
                  date={selectedDate}
                  todayCanonical={todayCanonical}
                  holidays={selectedDayHolidays}
                  occurrences={selectedDayEvents}
                  preferences={preferences}
                  decoration={resolvedTheme.decoration}
                  animateDecoration={resolvedTheme.animateDecoration}
                  onAddEventForDate={(date) =>
                    setModalState({ open: true, mode: 'create', initialDate: date })
                  }
                  onEditOccurrence={(occ) =>
                    setModalState({
                      open: true,
                      mode: 'edit',
                      event: occ.event,
                      occurrenceDate: occ.date,
                      initialDate: occ.date,
                    })
                  }
                  onDuplicateOccurrence={(occ) => {
                    const copy = duplicateEvent(occ.event);
                    setEvents((prev) => [...prev, copy]);
                    notify('رویداد کپی شد.');
                  }}
                  onDeleteOccurrence={handleDeleteRequest}
                />
              </div>
            )}

            {activeSection === 'theme-studio' && (
              <ThemeStudioView
                themeSettings={themeSettings}
                onUpdateTheme={setThemeSettings}
                preferences={preferences}
                onUpdatePreferences={setPreferences}
                customPresets={customPresets}
                onSaveCustomPresets={setCustomPresets}
                onNotify={notify}
              />
            )}

            {activeSection === 'seasonal' && (
              <SeasonalThemesView
                themeSettings={themeSettings}
                resolvedTheme={resolvedTheme}
                todayCanonical={todayCanonical}
                preferences={preferences}
                onUpdateTheme={setThemeSettings}
                onNotify={notify}
              />
            )}

            {activeSection === 'widget' && (
              <WidgetStudioView
                widgetSettings={widgetSettings}
                onUpdateWidget={setWidgetSettings}
                widgetResolvedTheme={widgetResolvedTheme}
                todayCanonical={todayCanonical}
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
                events={events}
                preferences={preferences}
                onOpenQuickAdd={(date) =>
                  setModalState({ open: true, mode: 'quick', initialDate: date })
                }
                onNotify={notify}
              />
            )}

            {activeSection === 'converter' && (
              <DateConverterView
                todayCanonical={todayCanonical}
                preferences={preferences}
                onJumpToDate={(canonical) => {
                  handleSelectDate(canonical);
                  setActiveSection('calendar');
                  setViewMode('month');
                }}
              />
            )}

            {activeSection === 'countdown' && (
              <CountdownView
                todayCanonical={todayCanonical}
                items={countdowns}
                preferences={preferences}
                onAdd={(item) => {
                  setCountdowns((prev) => [...prev, item]);
                  notify('شمارش معکوس اضافه شد.');
                }}
                onDelete={(id) => {
                  setCountdowns((prev) => prev.filter((x) => x.id !== id));
                  notify('شمارش معکوس حذف شد.');
                }}
              />
            )}

            {activeSection === 'search' && (
              <SearchView
                events={events}
                preferences={preferences}
                onSelectDate={(d) => {
                  handleSelectDate(d);
                  setActiveSection('calendar');
                }}
                onEditEvent={(ev) =>
                  setModalState({
                    open: true,
                    mode: 'edit',
                    event: ev,
                    occurrenceDate: ev.startDate,
                    initialDate: ev.startDate,
                  })
                }
              />
            )}

            {activeSection === 'settings' && (
              <SettingsView
                preferences={preferences}
                onUpdatePreferences={setPreferences}
                themeSettings={themeSettings}
                onUpdateTheme={setThemeSettings}
                widgetSettings={widgetSettings}
                events={events}
                countdowns={countdowns}
                customPresets={customPresets}
                onRestoreBackup={handleRestoreBackup}
                onNotify={notify}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Independent floating widget overlay (hidden while editing inside Widget Studio to avoid duplicate view) */}
      {widgetSettings.visible && activeSection !== 'widget' && (
        <FloatingWidget
          widgetSettings={widgetSettings}
          onUpdateWidget={setWidgetSettings}
          resolvedTheme={widgetResolvedTheme}
          todayCanonical={todayCanonical}
          selectedDate={selectedDate}
          onSelectDate={(d) => {
            handleSelectDate(d);
            setActiveSection('calendar');
          }}
          events={events}
          preferences={preferences}
          onOpenQuickAdd={(date) =>
            setModalState({ open: true, mode: 'quick', initialDate: date })
          }
          onHideWidget={() => setWidgetSettings((prev) => ({ ...prev, visible: false }))}
          variant="floating"
        />
      )}

      {/* Event / Quick Add Modal */}
      {modalState.open && (
        <EventModal
          mode={modalState.mode}
          initialDate={modalState.initialDate}
          existingEvent={modalState.event}
          occurrenceDate={modalState.occurrenceDate}
          preferences={preferences}
          onSave={handleSaveEvent}
          onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
        />
      )}

      {/* Recurring delete scope dialog */}
      {deleteTarget && (
        <div
          className="rz-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeleteTarget(null)}
        >
          <div className="rz-modal-box" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 8px', fontSize: '1.02rem' }}>حذف رویداد تکراری</h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--rz-text-muted)' }}>
              کدام بخش از رویداد «{deleteTarget.event.title}» حذف شود؟
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                type="button"
                className="rz-btn"
                onClick={() => handleConfirmDeleteScope('this')}
              >
                فقط همین نوبت
              </button>
              <button
                type="button"
                className="rz-btn"
                onClick={() => handleConfirmDeleteScope('future')}
              >
                این نوبت و نوبت‌های آینده
              </button>
              <button
                type="button"
                className="rz-btn rz-btn-danger"
                onClick={() => handleConfirmDeleteScope('all')}
              >
                حذف کل سری
              </button>
              <button
                type="button"
                className="rz-btn rz-btn-ghost"
                onClick={() => setDeleteTarget(null)}
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="rz-toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="rz-toast">
            <span>{t.text}</span>
            <button
              type="button"
              className="rz-widget-icon-btn"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              aria-label="بستن پیام"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
