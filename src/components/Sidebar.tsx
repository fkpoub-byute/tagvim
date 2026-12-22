import {
  Calendar,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutGrid,
  Palette,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
} from 'lucide-react';
import { useMemo } from 'react';
import type {
  CalendarEvent,
  CalendarPreferences,
  CanonicalDate,
} from '../types/calendar';
import {
  JALALI_MONTH_NAMES,
  WEEKDAY_SHORT_FA,
  formatNumber,
} from '../core/calendar/format';
import {
  addJalaliMonths,
  buildJalaliMonthGrid,
  canonicalToJalali,
} from '../core/calendar/jalali';
import { getHolidaysForDate, isOfficialHolidayDate } from '../core/holidays/holidayEngine';

export type AppSection =
  | 'calendar'
  | 'theme-studio'
  | 'seasonal'
  | 'converter'
  | 'countdown'
  | 'search'
  | 'widget'
  | 'settings';

interface SidebarProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  selectedDate: CanonicalDate;
  todayCanonical: CanonicalDate;
  onSelectDate: (date: CanonicalDate) => void;
  events: CalendarEvent[];
  preferences: CalendarPreferences;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  activeSeasonName?: string;
}

const NAV_ITEMS: Array<{ id: AppSection; label: string; icon: typeof Calendar }> = [
  { id: 'calendar', label: 'تقویم', icon: Calendar },
  { id: 'theme-studio', label: 'استودیوی ظاهر', icon: Palette },
  { id: 'seasonal', label: 'تم‌های فصلی', icon: Sparkles },
  { id: 'widget', label: 'ویجت دسکتاپ', icon: LayoutGrid },
  { id: 'converter', label: 'مبدل تاریخ', icon: RefreshCw },
  { id: 'countdown', label: 'شمارش معکوس', icon: Clock },
  { id: 'search', label: 'جستجو', icon: Search },
  { id: 'settings', label: 'تنظیمات', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  selectedDate,
  todayCanonical,
  onSelectDate,
  events,
  preferences,
  isOpenMobile,
  onCloseMobile,
  activeSeasonName,
}: SidebarProps) {
  const selectedJ = canonicalToJalali(selectedDate);
  const miniCells = useMemo(
    () => buildJalaliMonthGrid(selectedJ.year, selectedJ.month),
    [selectedJ.year, selectedJ.month]
  );

  const eventDateSet = useMemo(() => {
    const s = new Set<string>();
    for (const ev of events) {
      s.add(ev.startDate);
    }
    return s;
  }, [events]);

  const jumpMiniMonth = (delta: number) => {
    const next = addJalaliMonths(selectedJ.year, selectedJ.month, delta);
    const probe = buildJalaliMonthGrid(next.year, next.month).find(
      (c) => canonicalToJalali(c).month === next.month && canonicalToJalali(c).day === 1
    );
    if (probe) onSelectDate(probe);
  };

  return (
    <>
      {isOpenMobile && (
        <div
          className="rz-sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside className={`rz-sidebar ${isOpenMobile ? 'is-open' : ''}`} aria-label="منوی اصلی">
        <div className="rz-brand">
          <div className="rz-brand-mark" aria-hidden="true">
            ر
          </div>
          <div>
            <div className="rz-brand-name">روز (ROOZ)</div>
            <div className="rz-meta-line" style={{ fontSize: '0.74rem' }}>
              <span>تقویم ایرانی</span>
              {activeSeasonName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span style={{ color: 'var(--rz-accent)' }}>{activeSeasonName}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mini Solar Hijri Calendar */}
        <div className="rz-mini-cal">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
            <button
              type="button"
              className="rz-widget-icon-btn"
              onClick={() => jumpMiniMonth(-1)}
              aria-label="ماه قبل"
            >
              <ChevronRight size={15} />
            </button>
            <span style={{ fontSize: '0.82rem', fontWeight: 700 }} className="tabular-nums">
              {JALALI_MONTH_NAMES[selectedJ.month - 1]} {formatNumber(selectedJ.year, preferences.numerals)}
            </span>
            <button
              type="button"
              className="rz-widget-icon-btn"
              onClick={() => jumpMiniMonth(1)}
              aria-label="ماه بعد"
            >
              <ChevronLeft size={15} />
            </button>
          </div>
          <div className="rz-mini-grid">
            {WEEKDAY_SHORT_FA.map((w, i) => (
              <div
                key={w}
                style={{
                  textAlign: 'center',
                  fontSize: '0.68rem',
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
              const isOutside = j.month !== selectedJ.month;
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
                  className={`rz-mini-day tabular-nums ${isOutside ? 'is-outside' : ''} ${
                    isHol ? 'is-holiday' : ''
                  } ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => {
                    onSelectDate(canonical);
                    onSelectSection('calendar');
                    onCloseMobile();
                  }}
                >
                  {formatNumber(j.day, preferences.numerals)}
                  {hasEvent && <span className="rz-mini-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Navigation */}
        <nav className="rz-nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`rz-nav-item ${active ? 'is-active' : ''}`}
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
              >
                <Icon size={17} strokeWidth={1.9} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid var(--rz-border)' }}>
          <div className="rz-meta-line" style={{ fontSize: '0.72rem', gap: 5 }}>
            <CalendarClock size={13} />
            <span>منطقه زمانی:</span>
            <span>{preferences.timezone}</span>
          </div>
        </div>
      </aside>
    </>
  );
}
