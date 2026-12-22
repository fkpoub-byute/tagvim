import { CalendarPlus, Clock, Copy, Edit3, MapPin, Trash2 } from 'lucide-react';
import type {
  CalendarPreferences,
  CanonicalDate,
  EventOccurrence,
  ResolvedHoliday,
} from '../types/calendar';
import { formatDateLong, formatGregorianEnglish, getEquivalentDates } from '../core/calendar/converter';
import { formatNumber, formatTimeDisplay } from '../core/calendar/format';
import { EVENT_CATEGORY_META } from '../core/events/eventService';
import { HOLIDAY_CATEGORY_LABELS } from '../data/holidays/iranHolidays';
import { getReminderLabel } from '../core/notifications/reminderService';
import { SeasonalDecoration } from './SeasonalDecoration';
import type { DecorationType } from '../types/theme';

interface DayDetailDrawerProps {
  date: CanonicalDate;
  todayCanonical: CanonicalDate;
  holidays: ResolvedHoliday[];
  occurrences: EventOccurrence[];
  preferences: CalendarPreferences;
  decoration: DecorationType;
  animateDecoration: boolean;
  onAddEventForDate: (date: CanonicalDate) => void;
  onEditOccurrence: (occ: EventOccurrence) => void;
  onDuplicateOccurrence: (occ: EventOccurrence) => void;
  onDeleteOccurrence: (occ: EventOccurrence) => void;
}

export function DayDetailDrawer({
  date,
  todayCanonical,
  holidays,
  occurrences,
  preferences,
  decoration,
  animateDecoration,
  onAddEventForDate,
  onEditOccurrence,
  onDuplicateOccurrence,
  onDeleteOccurrence,
}: DayDetailDrawerProps) {
  const eq = getEquivalentDates(date, preferences.hijriConvention, preferences.hijriOffset);
  const isToday = date === todayCanonical;

  return (
    <section className="rz-surface rz-detail-panel" aria-label="جزئیات روز انتخاب‌شده">
      <SeasonalDecoration type={decoration} animate={animateDecoration} compact />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, position: 'relative' }}>
        <div className="rz-meta-line">
          <span>{isToday ? 'امروز' : 'روز انتخاب‌شده'}</span>
          {eq.weekdayIndex === 6 && (
            <>
              <span aria-hidden="true">·</span>
              <span style={{ color: 'var(--rz-holiday)' }}>تعطیل پایان هفته</span>
            </>
          )}
        </div>
        <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
          {formatDateLong(eq.jalali, 'jalali', preferences.numerals, eq.weekdayIndex)}
        </h2>
        <div className="rz-meta-line tabular-nums">
          <span>{formatGregorianEnglish(eq.gregorian)}</span>
          <span aria-hidden="true">·</span>
          <span>{formatDateLong(eq.hijri, 'hijri', preferences.numerals)} (محاسباتی)</span>
        </div>
      </div>

      <button
        type="button"
        className="rz-btn rz-btn-primary"
        style={{ width: '100%', position: 'relative' }}
        onClick={() => onAddEventForDate(date)}
      >
        <CalendarPlus size={16} />
        <span>افزودن رویداد در این روز</span>
      </button>

      <hr className="rz-divider" />

      {/* Holidays & Occasions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, position: 'relative' }}>
        <h3 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 700 }}>
          مناسبت‌ها و تعطیلات ({formatNumber(holidays.length, preferences.numerals)})
        </h3>
        {holidays.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--rz-text-muted)' }}>
            مناسبتی برای این روز ثبت نشده است.
          </p>
        ) : (
          holidays.map((h) => (
            <div
              key={h.id}
              style={{
                padding: '9px 11px',
                borderRadius: 'var(--rz-radius-control)',
                border: '1px solid var(--rz-border)',
                background: h.isOfficialHoliday ? 'var(--rz-holiday-soft)' : 'var(--rz-card-hover)',
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
              }}
            >
              <div
                style={{
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  color: h.isOfficialHoliday ? 'var(--rz-holiday)' : 'var(--rz-text)',
                }}
              >
                {h.title}
              </div>
              <div className="rz-meta-line" style={{ fontSize: '0.73rem' }}>
                <span>{HOLIDAY_CATEGORY_LABELS[h.category]}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {h.verification === 'verified'
                    ? 'تأییدشده'
                    : h.verification === 'calculated'
                    ? 'محاسباتی'
                    : 'فرهنگی'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{h.source}</span>
              </div>
            </div>
          ))
        )}
      </div>

      <hr className="rz-divider" />

      {/* User Events */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, position: 'relative' }}>
        <h3 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 700 }}>
          رویدادهای من ({formatNumber(occurrences.length, preferences.numerals)})
        </h3>
        {occurrences.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--rz-text-muted)' }}>
            هنوز رویدادی برای این تاریخ ندارید.
          </p>
        ) : (
          occurrences.map((occ) => (
            <div
              key={occ.occurrenceKey}
              style={{
                padding: '10px 11px',
                borderRadius: 'var(--rz-radius-control)',
                border: '1px solid var(--rz-border)',
                background: 'var(--rz-card)',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      background: occ.event.color,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontWeight: 600, fontSize: '0.87rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {occ.event.title}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
                  <button
                    type="button"
                    className="rz-widget-icon-btn"
                    onClick={() => onEditOccurrence(occ)}
                    title="ویرایش"
                    aria-label="ویرایش رویداد"
                  >
                    <Edit3 size={13} />
                  </button>
                  <button
                    type="button"
                    className="rz-widget-icon-btn"
                    onClick={() => onDuplicateOccurrence(occ)}
                    title="کپی"
                    aria-label="کپی رویداد"
                  >
                    <Copy size={13} />
                  </button>
                  <button
                    type="button"
                    className="rz-widget-icon-btn"
                    onClick={() => onDeleteOccurrence(occ)}
                    title="حذف"
                    aria-label="حذف رویداد"
                    style={{ color: 'var(--rz-holiday)' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="rz-meta-line tabular-nums" style={{ fontSize: '0.75rem' }}>
                <Clock size={12} />
                <span>
                  {occ.event.allDay
                    ? 'تمام روز'
                    : `${formatTimeDisplay(occ.event.startTime, preferences.numerals)}${
                        occ.event.endTime ? ` تا ${formatTimeDisplay(occ.event.endTime, preferences.numerals)}` : ''
                      }`}
                </span>
                <span aria-hidden="true">·</span>
                <span>{EVENT_CATEGORY_META[occ.event.category].labelFa}</span>
              </div>

              {occ.event.location && (
                <div className="rz-meta-line" style={{ fontSize: '0.74rem' }}>
                  <MapPin size={12} />
                  <span>{occ.event.location}</span>
                </div>
              )}

              {occ.event.reminders.length > 0 && (
                <div className="rz-meta-line" style={{ fontSize: '0.73rem' }}>
                  <span>یادآور: {occ.event.reminders.map(getReminderLabel).join('، ')}</span>
                </div>
              )}

              {occ.event.description && (
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--rz-text-muted)' }}>
                  {occ.event.description}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
