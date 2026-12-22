import { useMemo } from 'react';
import type {
  CalendarPreferences,
  CalendarSystem,
  CanonicalDate,
  EventOccurrence,
} from '../../types/calendar';
import type { DecorationType } from '../../types/theme';
import {
  WEEKDAY_NAMES_FA,
  formatNumber,
} from '../../core/calendar/format';
import { getEquivalentDates } from '../../core/calendar/converter';
import {
  buildGregorianMonthGrid,
  buildJalaliMonthGrid,
  getJalaliYearWeekNumber,
} from '../../core/calendar/jalali';
import { buildHijriMonthGrid } from '../../core/calendar/hijri';
import { getHolidaysForDate, isOfficialHolidayDate } from '../../core/holidays/holidayEngine';
import { SeasonalDecoration } from '../../components/SeasonalDecoration';

interface MonthViewProps {
  calendarSystem: CalendarSystem;
  viewYear: number;
  viewMonth: number;
  todayCanonical: CanonicalDate;
  selectedDate: CanonicalDate;
  occurrencesByDate: Record<CanonicalDate, EventOccurrence[]>;
  preferences: CalendarPreferences;
  decoration: DecorationType;
  animateDecoration: boolean;
  onSelectDate: (date: CanonicalDate) => void;
  onDoubleClickDate: (date: CanonicalDate) => void;
}

export function MonthView({
  calendarSystem,
  viewYear,
  viewMonth,
  todayCanonical,
  selectedDate,
  occurrencesByDate,
  preferences,
  decoration,
  animateDecoration,
  onSelectDate,
  onDoubleClickDate,
}: MonthViewProps) {
  const cells = useMemo(() => {
    if (calendarSystem === 'jalali') return buildJalaliMonthGrid(viewYear, viewMonth);
    if (calendarSystem === 'hijri') {
      return buildHijriMonthGrid(
        viewYear,
        viewMonth,
        preferences.hijriConvention,
        preferences.hijriOffset
      );
    }
    return buildGregorianMonthGrid(viewYear, viewMonth);
  }, [calendarSystem, viewYear, viewMonth, preferences.hijriConvention, preferences.hijriOffset]);

  return (
    <div className="rz-surface rz-calendar-card">
      <SeasonalDecoration type={decoration} animate={animateDecoration} />

      <div className="rz-weekday-row" style={{ position: 'relative' }}>
        {WEEKDAY_NAMES_FA.map((day, idx) => (
          <div
            key={day}
            className={`rz-weekday-header ${idx === 6 ? 'is-friday' : ''}`}
          >
            {day}
          </div>
        ))}
      </div>

      <div className="rz-month-grid" role="grid" style={{ position: 'relative' }}>
        {cells.map((canonical, index) => {
          const eq = getEquivalentDates(
            canonical,
            preferences.hijriConvention,
            preferences.hijriOffset
          );
          const primary =
            calendarSystem === 'jalali'
              ? eq.jalali
              : calendarSystem === 'hijri'
              ? eq.hijri
              : eq.gregorian;

          const isOutside = primary.month !== viewMonth || primary.year !== viewYear;
          const isToday = canonical === todayCanonical;
          const isSelected = canonical === selectedDate;
          const holidays = getHolidaysForDate(
            canonical,
            preferences.enabledHolidayCategories,
            preferences.hijriConvention,
            preferences.hijriOffset
          );
          const isHoliday = isOfficialHolidayDate(canonical, holidays, true);
          const dayEvents = occurrencesByDate[canonical] ?? [];

          const secondaryA =
            calendarSystem === 'jalali'
              ? `${formatNumber(eq.gregorian.day, preferences.numerals)}/${formatNumber(eq.gregorian.month, preferences.numerals)}`
              : `${formatNumber(eq.jalali.day, preferences.numerals)}/${formatNumber(eq.jalali.month, preferences.numerals)}`;

          const secondaryB =
            calendarSystem === 'hijri'
              ? `${formatNumber(eq.gregorian.day, preferences.numerals)}/${formatNumber(eq.gregorian.month, preferences.numerals)}`
              : `${formatNumber(eq.hijri.day, preferences.numerals)}/${formatNumber(eq.hijri.month, preferences.numerals)}`;

          const showWeekNum = preferences.showWeekNumbers && index % 7 === 0;

          return (
            <button
              key={canonical}
              type="button"
              role="gridcell"
              aria-selected={isSelected}
              aria-current={isToday ? 'date' : undefined}
              className={`rz-day-cell ${isOutside ? 'is-outside' : ''} ${
                isToday ? 'is-today' : ''
              } ${isSelected ? 'is-selected' : ''} ${isHoliday ? 'is-holiday' : ''}`}
              onClick={() => onSelectDate(canonical)}
              onDoubleClick={() => onDoubleClickDate(canonical)}
            >
              <div className="rz-day-top">
                <span className="rz-day-num tabular-nums">
                  {formatNumber(primary.day, preferences.numerals)}
                </span>
                <span className="rz-day-secondary tabular-nums">
                  {secondaryA} · {secondaryB}
                </span>
              </div>

              {showWeekNum && (
                <span
                  style={{
                    fontSize: '0.62rem',
                    color: 'var(--rz-text-muted)',
                    position: 'absolute',
                    insetInlineEnd: 6,
                    bottom: 4,
                  }}
                  className="tabular-nums"
                >
                  هـ{formatNumber(getJalaliYearWeekNumber(canonical), preferences.numerals)}
                </span>
              )}

              {holidays.length > 0 && (
                <div
                  className="rz-cell-holiday-label"
                  style={{
                    color: holidays[0].isOfficialHoliday
                      ? 'var(--rz-holiday)'
                      : 'var(--rz-accent)',
                  }}
                  title={holidays[0].title}
                >
                  {holidays[0].title}
                </div>
              )}

              {dayEvents.slice(0, preferences.compactDensity ? 1 : 2).map((occ) => (
                <div
                  key={occ.occurrenceKey}
                  className="rz-cell-event-chip"
                  style={{ background: occ.event.color }}
                  title={occ.event.title}
                >
                  {occ.event.title}
                </div>
              ))}

              {dayEvents.length > (preferences.compactDensity ? 1 : 2) && (
                <span style={{ fontSize: '0.65rem', color: 'var(--rz-text-muted)' }} className="tabular-nums">
                  +{formatNumber(dayEvents.length - (preferences.compactDensity ? 1 : 2), preferences.numerals)} دیگر
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
