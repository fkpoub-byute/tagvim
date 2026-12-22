import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import type { CalendarPreferences, CalendarSystem, SimpleDate } from '../../types/calendar';
import {
  dateInCalendarToCanonical,
  formatDateLong,
  formatGregorianEnglish,
  getEquivalentDates,
} from '../../core/calendar/converter';
import {
  GREGORIAN_MONTH_NAMES_FA,
  HIJRI_MONTH_NAMES,
  JALALI_MONTH_NAMES,
  formatNumber,
} from '../../core/calendar/format';
import { isValidGregorianDate, isValidJalali } from '../../core/calendar/jalali';
import { isValidHijri } from '../../core/calendar/hijri';

interface DateConverterViewProps {
  todayCanonical: string;
  preferences: CalendarPreferences;
  onJumpToDate: (canonical: string) => void;
}

export function DateConverterView({
  todayCanonical,
  preferences,
  onJumpToDate,
}: DateConverterViewProps) {
  const initialEq = getEquivalentDates(
    todayCanonical,
    preferences.hijriConvention,
    preferences.hijriOffset
  );

  const [sourceCal, setSourceCal] = useState<CalendarSystem>('jalali');
  const [year, setYear] = useState(initialEq.jalali.year);
  const [month, setMonth] = useState(initialEq.jalali.month);
  const [day, setDay] = useState(initialEq.jalali.day);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const switchSource = (cal: CalendarSystem) => {
    const valid = validateDate(sourceCal, { year, month, day });
    const currentEq = valid
      ? getEquivalentDates(
          dateInCalendarToCanonical(sourceCal, { year, month, day }, preferences.hijriConvention, preferences.hijriOffset),
          preferences.hijriConvention,
          preferences.hijriOffset
        )
      : initialEq;
    const nextDate =
      cal === 'jalali'
        ? currentEq.jalali
        : cal === 'hijri'
        ? currentEq.hijri
        : currentEq.gregorian;
    setSourceCal(cal);
    setYear(nextDate.year);
    setMonth(nextDate.month);
    setDay(nextDate.day);
  };

  function validateDate(cal: CalendarSystem, d: SimpleDate): boolean {
    if (cal === 'jalali') return isValidJalali(d.year, d.month, d.day);
    if (cal === 'hijri') return isValidHijri(d.year, d.month, d.day);
    return isValidGregorianDate(d.year, d.month, d.day);
  }

  const isValid = validateDate(sourceCal, { year, month, day });
  const eq = isValid
    ? getEquivalentDates(
        dateInCalendarToCanonical(sourceCal, { year, month, day }, preferences.hijriConvention, preferences.hijriOffset),
        preferences.hijriConvention,
        preferences.hijriOffset
      )
    : null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Clipboard may be blocked in sandboxed previews
    }
  };

  const monthNames =
    sourceCal === 'jalali'
      ? JALALI_MONTH_NAMES
      : sourceCal === 'hijri'
      ? HIJRI_MONTH_NAMES
      : GREGORIAN_MONTH_NAMES_FA;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 920 }}>
      <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700 }}>تبدیل هم‌زمان سه‌گانه تاریخ</h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--rz-text-muted)' }}>
              مبدأ را انتخاب کنید و معادل دقیق شمسی، میلادی و قمری (محاسباتی) را ببینید.
            </p>
          </div>
          <div className="rz-segmented">
            {([
              { id: 'jalali', label: 'از شمسی' },
              { id: 'gregorian', label: 'از میلادی' },
              { id: 'hijri', label: 'از قمری' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                className={`rz-seg-btn ${sourceCal === item.id ? 'is-active' : ''}`}
                onClick={() => switchSource(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
          <div>
            <label className="rz-label" htmlFor="conv-day">روز</label>
            <input
              id="conv-day"
              type="number"
              min={1}
              max={31}
              className="rz-input tabular-nums"
              value={day}
              onChange={(e) => setDay(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="rz-label" htmlFor="conv-month">ماه</label>
            <select
              id="conv-month"
              className="rz-select"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {monthNames.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {formatNumber(idx + 1, preferences.numerals)} - {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="rz-label" htmlFor="conv-year">سال</label>
            <input
              id="conv-year"
              type="number"
              min={sourceCal === 'jalali' ? 1200 : 1400}
              max={sourceCal === 'jalali' ? 1600 : 2300}
              className="rz-input tabular-nums"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>
        </div>

        {!isValid && (
          <div style={{ color: 'var(--rz-holiday)', fontWeight: 600, fontSize: '0.86rem' }}>
            تاریخ واردشده نامعتبر است (برای مثال ۳۰ اسفند فقط در سال‌های کبیسه وجود دارد).
          </div>
        )}
      </section>

      {eq && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          {[
            {
              key: 'jalali',
              label: 'هجری شمسی',
              primary: formatDateLong(eq.jalali, 'jalali', preferences.numerals, eq.weekdayIndex),
              numeric: `${eq.jalali.year}/${eq.jalali.month}/${eq.jalali.day}`,
              note: 'مبنای دقیق الگوریتم جلالی',
            },
            {
              key: 'gregorian',
              label: 'میلادی',
              primary: formatGregorianEnglish(eq.gregorian),
              numeric: eq.canonical,
              note: formatDateLong(eq.gregorian, 'gregorian', preferences.numerals),
            },
            {
              key: 'hijri',
              label: 'هجری قمری',
              primary: formatDateLong(eq.hijri, 'hijri', preferences.numerals),
              numeric: `${eq.hijri.year}/${eq.hijri.month}/${eq.hijri.day}`,
              note: `محاسباتی (${preferences.hijriConvention === 'astronomical' ? 'ام‌القری' : 'قراردادی'})`,
            },
          ].map((card) => (
            <div key={card.key} className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--rz-accent)' }}>
                  {card.label}
                </span>
                <button
                  type="button"
                  className="rz-widget-icon-btn"
                  onClick={() => copyText(card.key, `${card.primary} (${card.numeric})`)}
                  title="کپی تاریخ"
                >
                  {copiedKey === card.key ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
              <div style={{ fontSize: '1.12rem', fontWeight: 700 }}>{card.primary}</div>
              <div className="rz-meta-line tabular-nums">
                <span>{card.numeric}</span>
                <span aria-hidden="true">·</span>
                <span>{card.note}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {eq && (
        <div>
          <button
            type="button"
            className="rz-btn rz-btn-primary"
            onClick={() => onJumpToDate(eq.canonical)}
          >
            مشاهده این تاریخ در تقویم
          </button>
        </div>
      )}
    </div>
  );
}
