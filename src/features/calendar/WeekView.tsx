import { useMemo } from 'react';
import type {
  CalendarPreferences,
  CalendarSystem,
  CanonicalDate,
  EventOccurrence,
} from '../../types/calendar';
import {
  WEEKDAY_COMPACT_FA,
  formatNumber,
  formatTimeDisplay,
  pad2,
} from '../../core/calendar/format';
import { getEquivalentDates } from '../../core/calendar/converter';
import { getWeekDates } from '../../core/calendar/jalali';
import { getCurrentTimeInTimezone } from '../../core/calendar/timezone';

interface WeekViewProps {
  calendarSystem: CalendarSystem;
  selectedDate: CanonicalDate;
  todayCanonical: CanonicalDate;
  occurrencesByDate: Record<CanonicalDate, EventOccurrence[]>;
  preferences: CalendarPreferences;
  onSelectDate: (date: CanonicalDate) => void;
  onEditOccurrence: (occ: EventOccurrence) => void;
}

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 06:00 to 23:00

function timeToMinutes(t?: string): number {
  if (!t) return 9 * 60;
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function WeekView({
  calendarSystem,
  selectedDate,
  todayCanonical,
  occurrencesByDate,
  preferences,
  onSelectDate,
  onEditOccurrence,
}: WeekViewProps) {
  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const currentTime = useMemo(
    () => getCurrentTimeInTimezone(preferences.timezone),
    [preferences.timezone]
  );

  const nowMinutes = currentTime.hours * 60 + currentTime.minutes;

  return (
    <div className="rz-surface rz-calendar-card" style={{ padding: 12, overflowX: 'auto' }}>
      <div style={{ minWidth: 700 }}>
        {/* Header row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '56px repeat(7, minmax(0, 1fr))',
            gap: 4,
            marginBottom: 6,
          }}
        >
          <div />
          {weekDates.map((d, idx) => {
            const eq = getEquivalentDates(d, preferences.hijriConvention, preferences.hijriOffset);
            const p =
              calendarSystem === 'jalali'
                ? eq.jalali
                : calendarSystem === 'hijri'
                ? eq.hijri
                : eq.gregorian;
            const isToday = d === todayCanonical;
            const isSelected = d === selectedDate;
            return (
              <button
                key={d}
                type="button"
                onClick={() => onSelectDate(d)}
                style={{
                  border: isSelected ? '1px solid var(--rz-accent)' : '1px solid transparent',
                  background: isToday ? 'var(--rz-accent-soft)' : 'transparent',
                  borderRadius: 'var(--rz-radius-control)',
                  padding: '6px 4px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <span
                  style={{
                    fontSize: '0.74rem',
                    color: idx === 6 ? 'var(--rz-holiday)' : 'var(--rz-text-muted)',
                    fontWeight: 600,
                  }}
                >
                  {WEEKDAY_COMPACT_FA[idx]}
                </span>
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: '0.96rem',
                    fontWeight: 700,
                    color: isToday ? 'var(--rz-accent)' : 'var(--rz-text)',
                  }}
                >
                  {formatNumber(p.day, preferences.numerals)}
                </span>
              </button>
            );
          })}
        </div>

        {/* All-day row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '56px repeat(7, minmax(0, 1fr))',
            gap: 4,
            paddingBottom: 8,
            borderBottom: '1px solid var(--rz-border)',
          }}
        >
          <div style={{ fontSize: '0.68rem', color: 'var(--rz-text-muted)', alignSelf: 'center', textAlign: 'center' }}>
            تمام‌روز
          </div>
          {weekDates.map((d) => {
            const allDayEvs = (occurrencesByDate[d] ?? []).filter((o) => o.event.allDay);
            return (
              <div key={d} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {allDayEvs.map((occ) => (
                  <button
                    key={occ.occurrenceKey}
                    type="button"
                    className="rz-cell-event-chip"
                    style={{
                      background: occ.event.color,
                      border: 'none',
                      textAlign: 'start',
                      cursor: 'pointer',
                    }}
                    onClick={() => onEditOccurrence(occ)}
                  >
                    {occ.event.title}
                  </button>
                ))}
              </div>
            );
          })}
        </div>

        {/* Hourly rows */}
        <div style={{ position: 'relative' }}>
          {HOURS.map((hour) => (
            <div
              key={hour}
              style={{
                display: 'grid',
                gridTemplateColumns: '56px repeat(7, minmax(0, 1fr))',
                gap: 4,
                minHeight: 48,
                borderBottom: '1px solid var(--rz-border)',
              }}
            >
              <div
                className="tabular-nums"
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--rz-text-muted)',
                  textAlign: 'center',
                  paddingTop: 4,
                }}
              >
                {formatNumber(`${pad2(hour)}:00`, preferences.numerals)}
              </div>
              {weekDates.map((d) => {
                const slotEvents = (occurrencesByDate[d] ?? []).filter((o) => {
                  if (o.event.allDay) return false;
                  const startH = Math.floor(timeToMinutes(o.event.startTime) / 60);
                  return startH === hour;
                });
                const showNowLine =
                  d === todayCanonical && Math.floor(nowMinutes / 60) === hour;
                return (
                  <div
                    key={d}
                    onClick={() => onSelectDate(d)}
                    style={{
                      borderInlineStart: '1px solid var(--rz-border)',
                      padding: 2,
                      position: 'relative',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 2,
                    }}
                  >
                    {showNowLine && (
                      <div
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          insetInline: 0,
                          top: `${((nowMinutes % 60) / 60) * 100}%`,
                          height: 2,
                          background: 'var(--rz-holiday)',
                          pointerEvents: 'none',
                        }}
                      />
                    )}
                    {slotEvents.map((occ) => (
                      <button
                        key={occ.occurrenceKey}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditOccurrence(occ);
                        }}
                        style={{
                          flex: '1 1 auto',
                          minWidth: 0,
                          border: 'none',
                          borderRadius: 5,
                          padding: '3px 5px',
                          background: occ.event.color,
                          color: '#fff',
                          fontSize: '0.68rem',
                          textAlign: 'start',
                          cursor: 'pointer',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {formatTimeDisplay(occ.event.startTime, preferences.numerals)} {occ.event.title}
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
