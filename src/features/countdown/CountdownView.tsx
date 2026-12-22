import { Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { CalendarPreferences, CanonicalDate, CountdownItem } from '../../types/calendar';
import { formatDateLong, getEquivalentDates } from '../../core/calendar/converter';
import { formatNumber } from '../../core/calendar/format';
import { diffDays } from '../../core/calendar/jalali';

interface CountdownViewProps {
  todayCanonical: CanonicalDate;
  items: CountdownItem[];
  preferences: CalendarPreferences;
  onAdd: (item: CountdownItem) => void;
  onDelete: (id: string) => void;
}

const CAT_LABELS: Record<CountdownItem['category'], string> = {
  birthday: 'تولد',
  exam: 'آزمون',
  trip: 'سفر',
  anniversary: 'سالگرد',
  milestone: 'هدف / نقطه عطف',
  occasion: 'مناسبت',
};

export function CountdownView({
  todayCanonical,
  items,
  preferences,
  onAdd,
  onDelete,
}: CountdownViewProps) {
  const [title, setTitle] = useState('');
  const [targetDate, setTargetDate] = useState(todayCanonical);
  const [category, setCategory] = useState<CountdownItem['category']>('birthday');
  const [color, setColor] = useState('#0f766e');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return;
    onAdd({
      id: `cd_${Date.now().toString(36)}`,
      title: title.trim(),
      targetDate,
      calendar: 'jalali',
      category,
      color,
    });
    setTitle('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <form
        onSubmit={handleSubmit}
        className="rz-surface rz-calendar-card"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, alignItems: 'end' }}
      >
        <div>
          <label className="rz-label" htmlFor="cd-title">عنوان شمارش معکوس</label>
          <input
            id="cd-title"
            className="rz-input"
            placeholder="مثلاً: تولد، سفر، کنکور..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label className="rz-label" htmlFor="cd-date">تاریخ هدف</label>
          <input
            id="cd-date"
            type="date"
            className="rz-input tabular-nums"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </div>
        <div>
          <label className="rz-label" htmlFor="cd-cat">نوع</label>
          <select
            id="cd-cat"
            className="rz-select"
            value={category}
            onChange={(e) => setCategory(e.target.value as CountdownItem['category'])}
          >
            {Object.entries(CAT_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="rz-label" htmlFor="cd-col">رنگ</label>
          <input
            id="cd-col"
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="rz-input"
            style={{ padding: 4, height: 38, cursor: 'pointer' }}
          />
        </div>
        <button type="submit" className="rz-btn rz-btn-primary">
          <Plus size={16} />
          <span>افزودن</span>
        </button>
      </form>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 14 }}>
        {items.map((item) => {
          const days = diffDays(todayCanonical, item.targetDate);
          const eq = getEquivalentDates(
            item.targetDate,
            preferences.hijriConvention,
            preferences.hijriOffset
          );
          return (
            <div
              key={item.id}
              className="rz-surface rz-calendar-card"
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="rz-meta-line" style={{ color: item.color, fontWeight: 600 }}>
                  {CAT_LABELS[item.category]}
                </span>
                <button
                  type="button"
                  className="rz-widget-icon-btn"
                  onClick={() => onDelete(item.id)}
                  aria-label="حذف شمارش معکوس"
                  style={{ color: 'var(--rz-holiday)' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700 }}>{item.title}</div>
              <div
                className="tabular-nums"
                style={{ fontSize: '2.1rem', fontWeight: 800, color: item.color, lineHeight: 1.1 }}
              >
                {days === 0
                  ? 'امروز'
                  : days > 0
                  ? `${formatNumber(days, preferences.numerals)} روز`
                  : `${formatNumber(Math.abs(days), preferences.numerals)} روز گذشته`}
              </div>
              <div className="rz-meta-line tabular-nums">
                <span>{formatDateLong(eq.jalali, 'jalali', preferences.numerals)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
