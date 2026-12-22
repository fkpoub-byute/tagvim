import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  CalendarEvent,
  CalendarPreferences,
  CanonicalDate,
  EventCategory,
  RecurrenceEditScope,
  RecurrenceFrequency,
  ReminderOffset,
} from '../types/calendar';
import { formatDateLong, getEquivalentDates } from '../core/calendar/converter';
import { EVENT_CATEGORY_META } from '../core/events/eventService';
import { REMINDER_OFFSET_OPTIONS } from '../core/notifications/reminderService';
import { SEASONAL_THEMES } from '../core/seasonal-engine/seasonalThemes';

interface EventModalProps {
  mode: 'create' | 'edit' | 'quick';
  initialDate: CanonicalDate;
  existingEvent?: CalendarEvent;
  occurrenceDate?: CanonicalDate;
  preferences: CalendarPreferences;
  onSave: (
    data: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>,
    scope?: RecurrenceEditScope
  ) => void;
  onClose: () => void;
}

const COLOR_SWATCHES = [
  '#0f766e',
  '#2563eb',
  '#15803d',
  '#be123c',
  '#c2410c',
  '#7e22ce',
  '#a16207',
  '#334155',
];

export function EventModal({
  mode,
  initialDate,
  existingEvent,
  occurrenceDate,
  preferences,
  onSave,
  onClose,
}: EventModalProps) {
  const isEditingRecurring =
    mode === 'edit' && existingEvent && existingEvent.recurrence.frequency !== 'none';

  const [title, setTitle] = useState(existingEvent?.title ?? '');
  const [startDate, setStartDate] = useState(existingEvent?.startDate ?? initialDate);
  const [endDate, setEndDate] = useState(existingEvent?.endDate ?? '');
  const [allDay, setAllDay] = useState(existingEvent?.allDay ?? false);
  const [startTime, setStartTime] = useState(existingEvent?.startTime ?? '10:00');
  const [endTime, setEndTime] = useState(existingEvent?.endTime ?? '11:00');
  const [category, setCategory] = useState<EventCategory>(existingEvent?.category ?? 'personal');
  const [color, setColor] = useState(existingEvent?.color ?? '#0f766e');
  const [location, setLocation] = useState(existingEvent?.location ?? '');
  const [description, setDescription] = useState(existingEvent?.description ?? '');
  const [notes, setNotes] = useState(existingEvent?.notes ?? '');
  const [frequency, setFrequency] = useState<RecurrenceFrequency>(
    existingEvent?.recurrence.frequency ?? 'none'
  );
  const [interval, setInterval] = useState(existingEvent?.recurrence.interval ?? 1);
  const [anchorCalendar, setAnchorCalendar] = useState(
    existingEvent?.recurrence.anchorCalendar ?? preferences.defaultCalendar
  );
  const [reminders, setReminders] = useState<ReminderOffset[]>(existingEvent?.reminders ?? [15]);
  const [customReminderMin, setCustomReminderMin] = useState('');
  const [themeId, setThemeId] = useState(existingEvent?.themeId ?? '');
  const [themeDurationDays, setThemeDurationDays] = useState(existingEvent?.themeDurationDays ?? 0);
  const [themeAutoActivate, setThemeAutoActivate] = useState(
    existingEvent?.themeAutoActivate ?? false
  );
  const [editScope, setEditScope] = useState<RecurrenceEditScope>('all');
  const [error, setError] = useState<string | null>(null);

  const toggleReminder = (val: number) => {
    setReminders((prev) =>
      prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val].sort((a, b) => a - b)
    );
  };

  const addCustomReminder = () => {
    const num = Number(customReminderMin);
    if (!Number.isFinite(num) || num < 0 || num > 43200) return;
    if (!reminders.includes(num)) {
      setReminders((prev) => [...prev, Math.round(num)].sort((a, b) => a - b));
    }
    setCustomReminderMin('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('لطفاً عنوان رویداد را وارد کنید.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      setError('تاریخ شروع نامعتبر است.');
      return;
    }
    if (endDate && endDate < startDate) {
      setError('تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.');
      return;
    }
    onSave(
      {
        title: title.trim(),
        description: description.trim() || undefined,
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
        startDate,
        endDate: endDate || undefined,
        allDay,
        startTime: allDay ? undefined : startTime,
        endTime: allDay ? undefined : endTime,
        category,
        color,
        recurrence: {
          frequency,
          interval: Math.max(1, interval),
          anchorCalendar,
          until: existingEvent?.recurrence.until,
          count: existingEvent?.recurrence.count,
          exceptions: existingEvent?.recurrence.exceptions,
        },
        reminders,
        themeId: themeId || undefined,
        themeDurationDays: themeId ? Math.max(0, themeDurationDays) : undefined,
        themeAutoActivate: themeId ? themeAutoActivate : false,
      },
      isEditingRecurring ? editScope : 'all'
    );
    onClose();
  };

  const eq = /^\d{4}-\d{2}-\d{2}$/.test(startDate)
    ? getEquivalentDates(startDate, preferences.hijriConvention, preferences.hijriOffset)
    : null;

  return (
    <div className="rz-modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="rz-modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
            {mode === 'edit' ? 'ویرایش رویداد' : mode === 'quick' ? 'افزودن سریع رویداد' : 'رویداد جدید'}
          </h2>
          <button type="button" className="rz-btn rz-btn-icon rz-btn-ghost" onClick={onClose} aria-label="بستن">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label className="rz-label" htmlFor="ev-title">عنوان رویداد</label>
            <input
              id="ev-title"
              type="text"
              className="rz-input"
              placeholder="مثلاً: جلسه تیم، تولد سارا، امتحان..."
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              autoFocus
            />
          </div>

          <div className="rz-form-grid-2">
            <div>
              <label className="rz-label" htmlFor="ev-start">تاریخ شروع (میلادی مرجع)</label>
              <input
                id="ev-start"
                type="date"
                className="rz-input tabular-nums"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              {eq && (
                <div className="rz-meta-line" style={{ marginTop: 4, fontSize: '0.73rem' }}>
                  <span>شمسی: {formatDateLong(eq.jalali, 'jalali', preferences.numerals)}</span>
                </div>
              )}
            </div>
            <div>
              <label className="rz-label" htmlFor="ev-end">تاریخ پایان (اختیاری)</label>
              <input
                id="ev-end"
                type="date"
                className="rz-input tabular-nums"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              role="switch"
              aria-checked={allDay}
              className={`rz-toggle ${allDay ? 'is-on' : ''}`}
              onClick={() => setAllDay((v) => !v)}
            >
              <span className="rz-toggle-thumb" />
            </button>
            <span style={{ fontSize: '0.86rem' }}>رویداد تمام‌روز</span>
          </div>

          {!allDay && (
            <div className="rz-form-grid-2">
              <div>
                <label className="rz-label" htmlFor="ev-st">ساعت شروع</label>
                <input
                  id="ev-st"
                  type="time"
                  className="rz-input tabular-nums"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div>
                <label className="rz-label" htmlFor="ev-et">ساعت پایان</label>
                <input
                  id="ev-et"
                  type="time"
                  className="rz-input tabular-nums"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="rz-form-grid-2">
            <div>
              <label className="rz-label" htmlFor="ev-cat">دسته‌بندی</label>
              <select
                id="ev-cat"
                className="rz-select"
                value={category}
                onChange={(e) => {
                  const cat = e.target.value as EventCategory;
                  setCategory(cat);
                  setColor(EVENT_CATEGORY_META[cat].defaultColor);
                }}
              >
                {Object.entries(EVENT_CATEGORY_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.labelFa}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="rz-label">رنگ رویداد</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, height: 38 }}>
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`رنگ ${c}`}
                    onClick={() => setColor(c)}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: c,
                      border: color === c ? '2px solid var(--rz-text)' : '2px solid transparent',
                      outline: color === c ? '2px solid var(--rz-card)' : 'none',
                      outlineOffset: -3,
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {mode !== 'quick' && (
            <>
              <div className="rz-form-grid-2">
                <div>
                  <label className="rz-label" htmlFor="ev-loc">مکان</label>
                  <input
                    id="ev-loc"
                    type="text"
                    className="rz-input"
                    placeholder="دفتر، آنلاین، آدرس..."
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
                <div>
                  <label className="rz-label" htmlFor="ev-rec">تکرار</label>
                  <select
                    id="ev-rec"
                    className="rz-select"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as RecurrenceFrequency)}
                  >
                    <option value="none">بدون تکرار</option>
                    <option value="daily">روزانه</option>
                    <option value="weekly">هفتگی</option>
                    <option value="monthly">ماهانه</option>
                    <option value="yearly">سالانه</option>
                    <option value="custom">فاصله دلخواه (روز)</option>
                  </select>
                </div>
              </div>

              {frequency !== 'none' && (
                <div className="rz-form-grid-2">
                  <div>
                    <label className="rz-label" htmlFor="ev-int">فاصله تکرار</label>
                    <input
                      id="ev-int"
                      type="number"
                      min={1}
                      max={365}
                      className="rz-input tabular-nums"
                      value={interval}
                      onChange={(e) => setInterval(Math.max(1, Number(e.target.value) || 1))}
                    />
                  </div>
                  <div>
                    <label className="rz-label" htmlFor="ev-anchor">تقویم مبنای تکرار</label>
                    <select
                      id="ev-anchor"
                      className="rz-select"
                      value={anchorCalendar}
                      onChange={(e) => setAnchorCalendar(e.target.value as typeof anchorCalendar)}
                    >
                      <option value="jalali">هجری شمسی</option>
                      <option value="gregorian">میلادی</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="rz-label">یادآورها</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {REMINDER_OFFSET_OPTIONS.map((opt) => {
                    const active = reminders.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        className={`rz-btn ${active ? 'rz-btn-primary' : ''}`}
                        style={{ minHeight: 30, padding: '4px 10px', fontSize: '0.78rem' }}
                        onClick={() => toggleReminder(opt.value)}
                      >
                        {opt.labelFa}
                      </button>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <input
                    type="number"
                    className="rz-input tabular-nums"
                    placeholder="یادآور دلخواه (دقیقه قبل)"
                    value={customReminderMin}
                    onChange={(e) => setCustomReminderMin(e.target.value)}
                    style={{ maxWidth: 220 }}
                  />
                  <button type="button" className="rz-btn" onClick={addCustomReminder}>
                    افزودن
                  </button>
                </div>
              </div>

              <div>
                <label className="rz-label" htmlFor="ev-desc">توضیحات</label>
                <textarea
                  id="ev-desc"
                  className="rz-textarea"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="جزئیات کوتاه رویداد..."
                />
              </div>

              <div>
                <label className="rz-label" htmlFor="ev-notes">یادداشت شخصی</label>
                <textarea
                  id="ev-notes"
                  className="rz-textarea"
                  style={{ minHeight: 58 }}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div
                style={{
                  padding: 12,
                  borderRadius: 'var(--rz-radius-control)',
                  border: '1px solid var(--rz-border)',
                  background: 'var(--rz-card-hover)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <label className="rz-label" style={{ margin: 0 }} htmlFor="ev-theme">
                  اتصال تم بصری ویژه به این رویداد (اختیاری)
                </label>
                <select
                  id="ev-theme"
                  className="rz-select"
                  value={themeId}
                  onChange={(e) => setThemeId(e.target.value)}
                >
                  <option value="">بدون تم ویژه</option>
                  {SEASONAL_THEMES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nameFa} ({t.nameEn})
                    </option>
                  ))}
                </select>
                {themeId && (
                  <div className="rz-form-grid-2" style={{ alignItems: 'center' }}>
                    <div>
                      <label className="rz-label" htmlFor="ev-tdur">تعداد روز قبل/بعد فعال‌سازی</label>
                      <input
                        id="ev-tdur"
                        type="number"
                        min={0}
                        max={14}
                        className="rz-input tabular-nums"
                        value={themeDurationDays}
                        onChange={(e) => setThemeDurationDays(Number(e.target.value) || 0)}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 18 }}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={themeAutoActivate}
                        className={`rz-toggle ${themeAutoActivate ? 'is-on' : ''}`}
                        onClick={() => setThemeAutoActivate((v) => !v)}
                      >
                        <span className="rz-toggle-thumb" />
                      </button>
                      <span style={{ fontSize: '0.82rem' }}>فعال‌سازی خودکار</span>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {isEditingRecurring && occurrenceDate && (
            <div
              style={{
                padding: 10,
                borderRadius: 'var(--rz-radius-control)',
                border: '1px solid var(--rz-border-strong)',
                background: 'var(--rz-accent-soft)',
              }}
            >
              <div style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: 6 }}>
                دامنه اعمال تغییر روی سری تکراری:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {([
                  { id: 'this', label: 'فقط همین نوبت' },
                  { id: 'future', label: 'این و نوبت‌های بعدی' },
                  { id: 'all', label: 'کل سری' },
                ] as const).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`rz-btn ${editScope === s.id ? 'rz-btn-primary' : ''}`}
                    style={{ minHeight: 30, padding: '4px 10px', fontSize: '0.78rem' }}
                    onClick={() => setEditScope(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div style={{ color: 'var(--rz-holiday)', fontSize: '0.82rem', fontWeight: 600 }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
            <button type="button" className="rz-btn" onClick={onClose}>
              انصراف
            </button>
            <button type="submit" className="rz-btn rz-btn-primary">
              ذخیره رویداد
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
