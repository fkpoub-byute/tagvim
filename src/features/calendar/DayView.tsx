import { ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import type {
  CalendarPreferences,
  CanonicalDate,
  EventOccurrence,
  ResolvedHoliday,
} from '../../types/calendar';
import { formatDateLong, formatGregorianEnglish, getEquivalentDates } from '../../core/calendar/converter';
import { formatNumber, formatTimeDisplay, pad2 } from '../../core/calendar/format';
import { getCurrentTimeInTimezone } from '../../core/calendar/timezone';

interface DayViewProps {
  selectedDate: CanonicalDate;
  todayCanonical: CanonicalDate;
  holidays: ResolvedHoliday[];
  occurrences: EventOccurrence[];
  preferences: CalendarPreferences;
  onShiftDay: (delta: number) => void;
  onEditOccurrence: (occ: EventOccurrence) => void;
}

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

export function DayView({
  selectedDate,
  todayCanonical,
  holidays,
  occurrences,
  preferences,
  onShiftDay,
  onEditOccurrence,
}: DayViewProps) {
  const eq = getEquivalentDates(selectedDate, preferences.hijriConvention, preferences.hijriOffset);
  const now = getCurrentTimeInTimezone(preferences.timezone);
  const allDayEvents = occurrences.filter((o) => o.event.allDay);

  return (
    <div className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
            {formatDateLong(eq.jalali, 'jalali', preferences.numerals, eq.weekdayIndex)}
          </h2>
          <div className="rz-meta-line tabular-nums">
            <span>{formatGregorianEnglish(eq.gregorian)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDateLong(eq.hijri, 'hijri', preferences.numerals)} (محاسباتی)</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="rz-btn" onClick={() => onShiftDay(-1)}>
            <ChevronRight size={15} />
            <span>روز قبل</span>
          </button>
          <button type="button" className="rz-btn" onClick={() => onShiftDay(1)}>
            <span>روز بعد</span>
            <ChevronLeft size={15} />
          </button>
        </div>
      </div>

      {(holidays.length > 0 || allDayEvents.length > 0) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {holidays.map((h) => (
            <span
              key={h.id}
              style={{
                padding: '4px 10px',
                borderRadius: 'var(--rz-radius-control)',
                background: h.isOfficialHoliday ? 'var(--rz-holiday-soft)' : 'var(--rz-accent-soft)',
                color: h.isOfficialHoliday ? 'var(--rz-holiday)' : 'var(--rz-accent)',
                fontSize: '0.8rem',
                fontWeight: 600,
              }}
            >
              {h.title}
            </span>
          ))}
          {allDayEvents.map((occ) => (
            <button
              key={occ.occurrenceKey}
              type="button"
              onClick={() => onEditOccurrence(occ)}
              style={{
                border: 'none',
                padding: '4px 10px',
                borderRadius: 'var(--rz-radius-control)',
                background: occ.event.color,
                color: '#fff',
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              تمام‌روز: {occ.event.title}
            </button>
          ))}
        </div>
      )}

      <div>
        {HOURS.map((hour) => {
          const hourEvents = occurrences.filter((o) => {
            if (o.event.allDay) return false;
            const h = Number((o.event.startTime ?? '09:00').split(':')[0]);
            return h === hour;
          });
          const isCurrentHour = selectedDate === todayCanonical && now.hours === hour;
          return (
            <div key={hour} className="rz-hour-row" style={{ position: 'relative' }}>
              <div className="rz-hour-label tabular-nums">
                {formatNumber(`${pad2(hour)}:00`, preferences.numerals)}
              </div>
              <div style={{ padding: '4px 8px', display: 'flex', flexDirection: 'column', gap: 4, position: 'relative' }}>
                {isCurrentHour && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      insetInline: 0,
                      top: `${(now.minutes / 60) * 100}%`,
                      height: 2,
                      background: 'var(--rz-holiday)',
                    }}
                  />
                )}
                {hourEvents.map((occ) => (
                  <button
                    key={occ.occurrenceKey}
                    type="button"
                    onClick={() => onEditOccurrence(occ)}
                    style={{
                      border: 'none',
                      borderRadius: 'var(--rz-radius-control)',
                      background: occ.event.color,
                      color: '#fff',
                      padding: '8px 12px',
                      textAlign: 'start',
                      cursor: 'pointer',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{occ.event.title}</span>
                    <span className="tabular-nums" style={{ fontSize: '0.76rem', opacity: 0.92, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <Clock size={12} />
                        {formatTimeDisplay(occ.event.startTime, preferences.numerals)}
                        {occ.event.endTime ? ` تا ${formatTimeDisplay(occ.event.endTime, preferences.numerals)}` : ''}
                      </span>
                      {occ.event.location && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <MapPin size={12} />
                          {occ.event.location}
                        </span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
