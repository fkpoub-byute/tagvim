import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  List,
  Pin,
  PinOff,
  Plus,
  Square,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import type {
  CalendarEvent,
  CalendarPreferences,
  CanonicalDate,
  EventOccurrence,
} from '../../types/calendar';
import type { ResolvedTheme, WidgetDisplayMode, WidgetSettings } from '../../types/theme';
import { formatDateLong, formatGregorianEnglish, getEquivalentDates } from '../../core/calendar/converter';
import {
  JALALI_MONTH_NAMES,
  WEEKDAY_SHORT_FA,
  formatNumber,
  formatTimeDisplay,
} from '../../core/calendar/format';
import {
  addDays,
  addJalaliMonths,
  buildJalaliMonthGrid,
  canonicalToJalali,
} from '../../core/calendar/jalali';
import { getHolidaysForDate, getUpcomingHolidays, isOfficialHolidayDate } from '../../core/holidays/holidayEngine';
import { expandEventsInRange } from '../../core/events/eventService';
import { SeasonalDecoration } from '../../components/SeasonalDecoration';

interface FloatingWidgetProps {
  widgetSettings: WidgetSettings;
  onUpdateWidget: (next: WidgetSettings) => void;
  resolvedTheme: ResolvedTheme;
  todayCanonical: CanonicalDate;
  selectedDate: CanonicalDate;
  onSelectDate: (date: CanonicalDate) => void;
  events: CalendarEvent[];
  preferences: CalendarPreferences;
  onOpenQuickAdd: (date: CanonicalDate) => void;
  onOpenMainApp?: () => void;
  onHideWidget?: () => void;
  /** 'floating' = draggable overlay in preview, 'embedded' = live studio preview, 'standalone' = ?window=widget */
  variant: 'floating' | 'embedded' | 'standalone';
}

export function FloatingWidget({
  widgetSettings,
  onUpdateWidget,
  resolvedTheme,
  todayCanonical,
  selectedDate,
  onSelectDate,
  events,
  preferences,
  onOpenQuickAdd,
  onOpenMainApp,
  onHideWidget,
  variant,
}: FloatingWidgetProps) {
  const initialJ = canonicalToJalali(selectedDate);
  const [navYear, setNavYear] = useState(initialJ.year);
  const [navMonth, setNavMonth] = useState(initialJ.month);

  const dragOrigin = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const eqToday = useMemo(
    () => getEquivalentDates(todayCanonical, preferences.hijriConvention, preferences.hijriOffset),
    [todayCanonical, preferences.hijriConvention, preferences.hijriOffset]
  );

  const eqSelected = useMemo(
    () => getEquivalentDates(selectedDate, preferences.hijriConvention, preferences.hijriOffset),
    [selectedDate, preferences.hijriConvention, preferences.hijriOffset]
  );

  const miniCells = useMemo(() => buildJalaliMonthGrid(navYear, navMonth), [navYear, navMonth]);

  const upcomingHolidays = useMemo(
    () =>
      getUpcomingHolidays(
        todayCanonical,
        30,
        preferences.enabledHolidayCategories,
        preferences.hijriConvention,
        preferences.hijriOffset
      ),
    [todayCanonical, preferences]
  );

  const upcomingOccurrences = useMemo<EventOccurrence[]>(
    () => expandEventsInRange(events, todayCanonical, addDays(todayCanonical, 14)),
    [events, todayCanonical]
  );

  const eventDateSet = useMemo(() => {
    const s = new Set<string>();
    const start = miniCells[0];
    const end = miniCells[miniCells.length - 1];
    if (!start || !end) return s;
    for (const o of expandEventsInRange(events, start, end)) {
      s.add(o.date);
    }
    return s;
  }, [events, miniCells]);

  const handleHeaderPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (variant !== 'floating') return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOrigin.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: widgetSettings.position.x,
      origY: widgetSettings.position.y,
    };
  };

  const handleHeaderPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragOrigin.current || variant !== 'floating') return;
    const dx = e.clientX - dragOrigin.current.startX;
    const dy = e.clientY - dragOrigin.current.startY;
    // In RTL, left positioning uses clientX clamped inside viewport
    const nextX = Math.max(12, Math.min(window.innerWidth - 180, dragOrigin.current.origX + dx));
    const nextY = Math.max(12, Math.min(window.innerHeight - 100, dragOrigin.current.origY + dy));
    onUpdateWidget({
      ...widgetSettings,
      position: { x: Math.round(nextX), y: Math.round(nextY) },
    });
  };

  const handleHeaderPointerUp = () => {
    dragOrigin.current = null;
  };

  const setMode = (mode: WidgetDisplayMode) => {
    onUpdateWidget({ ...widgetSettings, displayMode: mode });
  };

  const shiftMonth = (delta: number) => {
    const next = addJalaliMonths(navYear, navMonth, delta);
    setNavYear(next.year);
    setNavMonth(next.month);
  };

  const nextHoliday = upcomingHolidays[0];
  const nextEvent = upcomingOccurrences[0];
  const todayEvents = upcomingOccurrences.filter((o) => o.date === todayCanonical);
  const tomorrowCanonical = addDays(todayCanonical, 1);
  const tomorrowEvents = upcomingOccurrences.filter((o) => o.date === tomorrowCanonical);

  const widgetStyle: CSSProperties = {
    ...(resolvedTheme.cssVars as CSSProperties),
    fontSize: `calc(14px * ${widgetSettings.independentFontScale})`,
    ...(variant === 'floating'
      ? {
          left: widgetSettings.position.x,
          top: widgetSettings.position.y,
          width:
            widgetSettings.displayMode === 'expanded'
              ? Math.max(360, widgetSettings.size.width)
              : widgetSettings.displayMode === 'compact'
              ? 280
              : widgetSettings.size.width,
          minWidth: 260,
          zIndex: widgetSettings.alwaysOnTop ? 95 : 40,
        }
      : {
          width:
            widgetSettings.displayMode === 'expanded'
              ? 'min(420px, 100%)'
              : widgetSettings.displayMode === 'compact'
              ? 'min(290px, 100%)'
              : 'min(340px, 100%)',
        }),
  };

  return (
    <div
      className={`rz-widget-shell ${variant === 'floating' ? 'rz-widget-floating' : ''}`}
      data-style={resolvedTheme.styleId}
      data-mode={resolvedTheme.effectiveMode}
      data-season={resolvedTheme.activeSeason?.id ?? 'none'}
      style={widgetStyle}
      aria-label="ویجت دسکتاپ روز"
    >
      <SeasonalDecoration
        type={widgetSettings.enableDecorations ? resolvedTheme.decoration : 'none'}
        animate={resolvedTheme.animateDecoration}
        compact
      />

      {/* Header bar with drag handle and quick mode switch */}
      <div
        className="rz-widget-header"
        style={{ position: 'relative' }}
        onPointerDown={handleHeaderPointerDown}
        onPointerMove={handleHeaderPointerMove}
        onPointerUp={handleHeaderPointerUp}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ fontWeight: 800, fontSize: '0.84rem', color: 'var(--rz-accent)' }}>
            روز
          </span>
          {resolvedTheme.activeSeason && (
            <span style={{ fontSize: '0.7rem', color: 'var(--rz-text-muted)' }}>
              · {resolvedTheme.activeSeason.nameFa}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button
            type="button"
            className={`rz-widget-icon-btn ${widgetSettings.displayMode === 'compact' ? 'is-active' : ''}`}
            onClick={() => setMode('compact')}
            title="حالت فشرده"
          >
            <Square size={12} />
          </button>
          <button
            type="button"
            className={`rz-widget-icon-btn ${widgetSettings.displayMode === 'mini-calendar' ? 'is-active' : ''}`}
            onClick={() => setMode('mini-calendar')}
            title="تقویم کوچک"
          >
            <Calendar size={13} />
          </button>
          <button
            type="button"
            className={`rz-widget-icon-btn ${widgetSettings.displayMode === 'agenda' ? 'is-active' : ''}`}
            onClick={() => setMode('agenda')}
            title="برنامه روز"
          >
            <List size={13} />
          </button>
          <button
            type="button"
            className={`rz-widget-icon-btn ${widgetSettings.displayMode === 'expanded' ? 'is-active' : ''}`}
            onClick={() => setMode('expanded')}
            title="حالت گسترده"
          >
            <ExternalLink size={12} />
          </button>
          <button
            type="button"
            className={`rz-widget-icon-btn ${widgetSettings.alwaysOnTop ? 'is-active' : ''}`}
            onClick={() =>
              onUpdateWidget({ ...widgetSettings, alwaysOnTop: !widgetSettings.alwaysOnTop })
            }
            title={widgetSettings.alwaysOnTop ? 'سنجاق شده (Always on Top)' : 'سنجاق کردن'}
          >
            {widgetSettings.alwaysOnTop ? <Pin size={12} /> : <PinOff size={12} />}
          </button>
          {onHideWidget && variant === 'floating' && (
            <button
              type="button"
              className="rz-widget-icon-btn"
              onClick={onHideWidget}
              title="بستن ویجت"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Mode 1: Compact */}
      {widgetSettings.displayMode === 'compact' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, position: 'relative' }}>
          <div className="rz-widget-date-hero">
            <span className="rz-widget-big-day tabular-nums">
              {formatNumber(eqToday.jalali.day, preferences.numerals)}
            </span>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                {JALALI_MONTH_NAMES[eqToday.jalali.month - 1]}{' '}
                {formatNumber(eqToday.jalali.year, preferences.numerals)}
              </span>
              <span style={{ fontSize: '0.74rem', color: 'var(--rz-text-muted)' }}>
                {formatGregorianEnglish(eqToday.gregorian)}
              </span>
            </div>
          </div>

          {nextHoliday && (
            <div className="rz-widget-row">
              <span style={{ fontSize: '0.74rem', color: 'var(--rz-text-muted)' }}>مناسبت بعدی</span>
              <span style={{ fontWeight: 600, fontSize: '0.76rem', color: nextHoliday.isOfficialHoliday ? 'var(--rz-holiday)' : 'var(--rz-accent)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 165 }}>
                {nextHoliday.title}
              </span>
            </div>
          )}

          {nextEvent && (
            <div className="rz-widget-row">
              <span style={{ fontSize: '0.74rem', color: 'var(--rz-text-muted)' }}>رویداد</span>
              <span style={{ fontWeight: 600, fontSize: '0.76rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 165 }}>
                {nextEvent.event.title}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Mode 2 & 4: Mini Calendar (also top section of Expanded) */}
      {(widgetSettings.displayMode === 'mini-calendar' ||
        widgetSettings.displayMode === 'expanded') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <button type="button" className="rz-widget-icon-btn" onClick={() => shiftMonth(-1)} aria-label="ماه قبل">
              <ChevronRight size={14} />
            </button>
            <span style={{ fontWeight: 700, fontSize: '0.86rem' }} className="tabular-nums">
              {JALALI_MONTH_NAMES[navMonth - 1]} {formatNumber(navYear, preferences.numerals)}
            </span>
            <button type="button" className="rz-widget-icon-btn" onClick={() => shiftMonth(1)} aria-label="ماه بعد">
              <ChevronLeft size={14} />
            </button>
          </div>

          <div className="rz-widget-mini-grid">
            {WEEKDAY_SHORT_FA.map((w, i) => (
              <div
                key={w}
                style={{
                  textAlign: 'center',
                  fontSize: '0.67rem',
                  fontWeight: 600,
                  color: i === 6 ? 'var(--rz-holiday)' : 'var(--rz-text-muted)',
                  paddingBottom: 2,
                }}
              >
                {w}
              </div>
            ))}
            {miniCells.map((canonical) => {
              const j = canonicalToJalali(canonical);
              const isOutside = j.month !== navMonth;
              const isToday = canonical === todayCanonical;
              const isSelected = canonical === selectedDate;
              const hols = getHolidaysForDate(
                canonical,
                preferences.enabledHolidayCategories,
                preferences.hijriConvention,
                preferences.hijriOffset
              );
              const isHol = isOfficialHolidayDate(canonical, hols, true);
              const hasEvent = eventDateSet.has(canonical);
              return (
                <button
                  key={canonical}
                  type="button"
                  className={`rz-widget-mini-cell tabular-nums ${isOutside ? 'is-outside' : ''} ${
                    isHol ? 'is-holiday' : ''
                  } ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => onSelectDate(canonical)}
                >
                  {formatNumber(j.day, preferences.numerals)}
                  {hasEvent && <span className="rz-mini-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mode 3: Agenda */}
      {widgetSettings.displayMode === 'agenda' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, position: 'relative' }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--rz-text-muted)' }}>
            امروز · {formatDateLong(eqToday.jalali, 'jalali', preferences.numerals)}
          </div>
          {todayEvents.length === 0 ? (
            <div className="rz-widget-row" style={{ color: 'var(--rz-text-muted)', fontSize: '0.76rem' }}>
              رویدادی برای امروز ندارید.
            </div>
          ) : (
            todayEvents.map((o) => (
              <div key={o.occurrenceKey} className="rz-widget-row">
                <span style={{ fontWeight: 600, fontSize: '0.78rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {o.event.title}
                </span>
                <span className="tabular-nums" style={{ fontSize: '0.72rem', color: 'var(--rz-text-muted)' }}>
                  {o.event.allDay ? 'تمام‌روز' : formatTimeDisplay(o.event.startTime, preferences.numerals)}
                </span>
              </div>
            ))
          )}
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--rz-text-muted)', marginTop: 4 }}>
            فردا
          </div>
          {tomorrowEvents.length === 0 ? (
            <div className="rz-widget-row" style={{ color: 'var(--rz-text-muted)', fontSize: '0.76rem' }}>
              برنامه‌ای برای فردا ثبت نشده.
            </div>
          ) : (
            tomorrowEvents.map((o) => (
              <div key={o.occurrenceKey} className="rz-widget-row">
                <span style={{ fontWeight: 600, fontSize: '0.78rem' }}>{o.event.title}</span>
                <span className="tabular-nums" style={{ fontSize: '0.72rem', color: 'var(--rz-text-muted)' }}>
                  {o.event.allDay ? 'تمام‌روز' : formatTimeDisplay(o.event.startTime, preferences.numerals)}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Expanded mode footer details */}
      {widgetSettings.displayMode === 'expanded' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, borderTop: '1px solid var(--rz-border)', paddingTop: 8, position: 'relative' }}>
          <div className="rz-meta-line tabular-nums" style={{ fontSize: '0.72rem' }}>
            <span>{formatGregorianEnglish(eqSelected.gregorian)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDateLong(eqSelected.hijri, 'hijri', preferences.numerals)} (محاسباتی)</span>
          </div>
          {upcomingOccurrences.slice(0, 3).map((o) => (
            <div key={o.occurrenceKey} className="rz-widget-row">
              <span style={{ fontWeight: 600, fontSize: '0.76rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {o.event.title}
              </span>
              <span className="tabular-nums" style={{ fontSize: '0.7rem', color: 'var(--rz-text-muted)' }}>
                {o.event.allDay ? 'تمام‌روز' : formatTimeDisplay(o.event.startTime, preferences.numerals)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Quick actions footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingTop: 4, position: 'relative' }}>
        <button
          type="button"
          className="rz-btn rz-btn-primary"
          style={{ minHeight: 30, padding: '3px 10px', fontSize: '0.75rem' }}
          onClick={() => onOpenQuickAdd(selectedDate)}
        >
          <Plus size={13} />
          <span>رویداد</span>
        </button>

        {onOpenMainApp && (
          <button
            type="button"
            className="rz-btn"
            style={{ minHeight: 30, padding: '3px 10px', fontSize: '0.74rem' }}
            onClick={onOpenMainApp}
          >
            برنامه اصلی
          </button>
        )}
      </div>
    </div>
  );
}
