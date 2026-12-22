import { Search as SearchIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CalendarEvent, CalendarPreferences } from '../../types/calendar';
import { HOLIDAY_CATEGORY_LABELS, HOLIDAY_RECORDS } from '../../data/holidays/iranHolidays';
import { searchEventsAndHolidays } from '../../core/events/search';
import { formatDateLong, getEquivalentDates } from '../../core/calendar/converter';
import { EVENT_CATEGORY_META } from '../../core/events/eventService';

interface SearchViewProps {
  events: CalendarEvent[];
  preferences: CalendarPreferences;
  onSelectDate: (canonical: string) => void;
  onEditEvent: (ev: CalendarEvent) => void;
}

export function SearchView({
  events,
  preferences,
  onSelectDate,
  onEditEvent,
}: SearchViewProps) {
  const [query, setQuery] = useState('');

  const results = useMemo(
    () => searchEventsAndHolidays(query, events, HOLIDAY_RECORDS),
    [query, events]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 920 }}>
      <div className="rz-surface rz-calendar-card" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <SearchIcon size={18} style={{ color: 'var(--rz-text-muted)', flexShrink: 0 }} />
        <input
          type="search"
          className="rz-input"
          style={{ border: 'none', background: 'transparent', boxShadow: 'none' }}
          placeholder="جستجو در عنوان، توضیحات، مکان، یادداشت‌ها و مناسبت‌ها (با نرمال‌سازی حروف و اعداد فارسی/لاتین)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
      </div>

      {!query.trim() ? (
        <div className="rz-surface rz-calendar-card" style={{ color: 'var(--rz-text-muted)', fontSize: '0.88rem' }}>
          عبارتی مانند «نوروز»، «یلدا»، «جلسه»، «کریسمس» یا نام مکان را تایپ کنید.
        </div>
      ) : (
        <>
          <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700 }}>
              رویدادهای من ({results.events.length})
            </h2>
            {results.events.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--rz-text-muted)' }}>
                رویدادی مطابق با جستجو یافت نشد.
              </p>
            ) : (
              results.events.map((ev) => {
                const eq = getEquivalentDates(ev.startDate, preferences.hijriConvention, preferences.hijriOffset);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onEditEvent(ev)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 12px',
                      borderRadius: 'var(--rz-radius-control)',
                      border: '1px solid var(--rz-border)',
                      background: 'var(--rz-card)',
                      cursor: 'pointer',
                      textAlign: 'start',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{ev.title}</div>
                      <div className="rz-meta-line" style={{ fontSize: '0.76rem' }}>
                        <span>{EVENT_CATEGORY_META[ev.category].labelFa}</span>
                        {ev.location && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{ev.location}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <span className="rz-meta-line tabular-nums">
                      {formatDateLong(eq.jalali, 'jalali', preferences.numerals)}
                    </span>
                  </button>
                );
              })
            )}
          </section>

          <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700 }}>
              مناسبت‌ها و تعطیلات ({results.holidays.length})
            </h2>
            {results.holidays.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--rz-text-muted)' }}>
                مناسبتی یافت نشد.
              </p>
            ) : (
            results.holidays.map((h) => (
              <div
                key={h.id}
                style={{
                  padding: '9px 12px',
                  borderRadius: 'var(--rz-radius-control)',
                  border: '1px solid var(--rz-border)',
                  background: h.isOfficialHoliday ? 'var(--rz-holiday-soft)' : 'var(--rz-card-hover)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                }}
              >
                <div style={{ fontWeight: 600, color: h.isOfficialHoliday ? 'var(--rz-holiday)' : 'var(--rz-text)' }}>
                  {h.title}
                </div>
                <div className="rz-meta-line" style={{ fontSize: '0.76rem' }}>
                  <span>{HOLIDAY_CATEGORY_LABELS[h.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{h.description}</span>
                  <span aria-hidden="true">·</span>
                  <span>{h.source}</span>
                </div>
              </div>
            ))
            )}
          </section>
        </>
      )}
    </div>
  );
}
