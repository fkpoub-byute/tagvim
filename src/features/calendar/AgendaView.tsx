import { Clock, MapPin } from 'lucide-react';
import { useMemo } from 'react';
import type {
  CalendarPreferences,
  CanonicalDate,
  EventOccurrence,
} from '../../types/calendar';
import { formatDateLong, getEquivalentDates } from '../../core/calendar/converter';
import { formatTimeDisplay } from '../../core/calendar/format';
import { addDays, diffDays } from '../../core/calendar/jalali';
import { getUpcomingHolidays } from '../../core/holidays/holidayEngine';

interface AgendaViewProps {
  todayCanonical: CanonicalDate;
  occurrences: EventOccurrence[];
  preferences: CalendarPreferences;
  onSelectDate: (date: CanonicalDate) => void;
  onEditOccurrence: (occ: EventOccurrence) => void;
}

export function AgendaView({
  todayCanonical,
  occurrences,
  preferences,
  onSelectDate,
  onEditOccurrence,
}: AgendaViewProps) {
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

  const groups = useMemo(() => {
    const tomorrow = addDays(todayCanonical, 1);
    const weekEnd = addDays(todayCanonical, 7);

    const bucket = (
      title: string,
      filter: (d: CanonicalDate) => boolean
    ) => ({
      title,
      events: occurrences.filter((o) => filter(o.date)),
      holidays: upcomingHolidays.filter((h) => filter(h.canonicalDate)),
    });

    return [
      bucket('امروز', (d) => d === todayCanonical),
      bucket('فردا', (d) => d === tomorrow),
      bucket('این هفته', (d) => d > tomorrow && d <= weekEnd),
      bucket('بعداً (تا ۳۰ روز آینده)', (d) => d > weekEnd && diffDays(todayCanonical, d) <= 30),
    ];
  }, [todayCanonical, occurrences, upcomingHolidays]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {groups.map((g) => (
        <section key={g.title} className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>{g.title}</h2>
          {g.events.length === 0 && g.holidays.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--rz-text-muted)' }}>
              موردی برای این بازه ثبت نشده است.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {g.holidays.map((h) => {
                const eq = getEquivalentDates(h.canonicalDate, preferences.hijriConvention, preferences.hijriOffset);
                return (
                  <button
                    key={`${h.id}_${h.canonicalDate}`}
                    type="button"
                    onClick={() => onSelectDate(h.canonicalDate)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                      padding: '9px 12px',
                      borderRadius: 'var(--rz-radius-control)',
                      border: '1px solid var(--rz-border)',
                      background: h.isOfficialHoliday ? 'var(--rz-holiday-soft)' : 'var(--rz-accent-soft)',
                      cursor: 'pointer',
                      textAlign: 'start',
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 600,
                        fontSize: '0.88rem',
                        color: h.isOfficialHoliday ? 'var(--rz-holiday)' : 'var(--rz-accent)',
                      }}
                    >
                      {h.title}
                    </span>
                    <span className="rz-meta-line tabular-nums">
                      <span>{formatDateLong(eq.jalali, 'jalali', preferences.numerals)}</span>
                    </span>
                  </button>
                );
              })}

              {g.events.map((occ) => {
                const eq = getEquivalentDates(occ.date, preferences.hijriConvention, preferences.hijriOffset);
                return (
                  <button
                    key={occ.occurrenceKey}
                    type="button"
                    onClick={() => onEditOccurrence(occ)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                      padding: '10px 12px',
                      borderRadius: 'var(--rz-radius-control)',
                      border: '1px solid var(--rz-border)',
                      background: 'var(--rz-card)',
                      cursor: 'pointer',
                      textAlign: 'start',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      <span
                        aria-hidden="true"
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          background: occ.event.color,
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{occ.event.title}</div>
                        <div className="rz-meta-line tabular-nums" style={{ fontSize: '0.76rem' }}>
                          <Clock size={12} />
                          <span>
                            {occ.event.allDay
                              ? 'تمام‌روز'
                              : formatTimeDisplay(occ.event.startTime, preferences.numerals)}
                          </span>
                          {occ.event.location && (
                            <>
                              <span aria-hidden="true">·</span>
                              <MapPin size={12} />
                              <span>{occ.event.location}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="rz-meta-line tabular-nums">
                      <span>{formatDateLong(eq.jalali, 'jalali', preferences.numerals, eq.weekdayIndex)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
