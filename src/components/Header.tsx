import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
} from 'lucide-react';
import type { CalendarSystem, CalendarViewMode } from '../types/calendar';
import type { AppSection } from './Sidebar';

interface HeaderProps {
  activeSection: AppSection;
  title: string;
  viewMode: CalendarViewMode;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  calendarSystem: CalendarSystem;
  onChangeCalendarSystem: (cal: CalendarSystem) => void;
  onNavigatePeriod: (delta: number) => void;
  onGoToday: () => void;
  onOpenQuickAdd: () => void;
  onOpenSearch: () => void;
  widgetVisible: boolean;
  onToggleWidget: () => void;
  effectiveMode: 'light' | 'dark';
  onToggleColorMode: () => void;
  onOpenMobileMenu: () => void;
}

const SECTION_TITLES: Record<AppSection, string> = {
  calendar: '',
  'theme-studio': 'استودیوی ظاهر و شخصی‌سازی',
  seasonal: 'تم‌های فصلی و مناسبتی',
  converter: 'مبدل سه‌گانه تاریخ',
  countdown: 'شمارش معکوس رویدادها',
  search: 'جستجو در رویدادها و مناسبت‌ها',
  widget: 'مدیریت ویجت دسکتاپ',
  settings: 'تنظیمات و پشتیبان‌گیری',
};

export function Header({
  activeSection,
  title,
  viewMode,
  onChangeViewMode,
  calendarSystem,
  onChangeCalendarSystem,
  onNavigatePeriod,
  onGoToday,
  onOpenQuickAdd,
  onOpenSearch,
  widgetVisible,
  onToggleWidget,
  effectiveMode,
  onToggleColorMode,
  onOpenMobileMenu,
}: HeaderProps) {
  const isCalendar = activeSection === 'calendar';
  const headingText = isCalendar ? title : SECTION_TITLES[activeSection];

  return (
    <header className="rz-surface rz-header">
      <div className="rz-header-group">
        <button
          type="button"
          className="rz-btn rz-btn-icon rz-btn-ghost md:hidden"
          onClick={onOpenMobileMenu}
          aria-label="باز کردن منو"
        >
          <Menu size={18} />
        </button>

        {isCalendar && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              className="rz-btn rz-btn-icon"
              onClick={() => onNavigatePeriod(-1)}
              aria-label="دوره قبل"
            >
              <ChevronRight size={17} />
            </button>
            <button type="button" className="rz-btn" onClick={onGoToday}>
              امروز
            </button>
            <button
              type="button"
              className="rz-btn rz-btn-icon"
              onClick={() => onNavigatePeriod(1)}
              aria-label="دوره بعد"
            >
              <ChevronLeft size={17} />
            </button>
          </div>
        )}

        <h1 className="rz-header-title">{headingText}</h1>
      </div>

      <div className="rz-header-group" style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        {isCalendar && (
          <>
            <div className="rz-segmented" role="tablist" aria-label="سیستم تقویم">
              {([
                { id: 'jalali', label: 'شمسی' },
                { id: 'gregorian', label: 'میلادی' },
                { id: 'hijri', label: 'قمری' },
              ] as const).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={calendarSystem === c.id}
                  className={`rz-seg-btn ${calendarSystem === c.id ? 'is-active' : ''}`}
                  onClick={() => onChangeCalendarSystem(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="rz-segmented" role="tablist" aria-label="نمای تقویم">
              {([
                { id: 'month', label: 'ماهانه' },
                { id: 'week', label: 'هفتگی' },
                { id: 'day', label: 'روزانه' },
                { id: 'agenda', label: 'برنامه' },
              ] as const).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  role="tab"
                  aria-selected={viewMode === v.id}
                  className={`rz-seg-btn ${viewMode === v.id ? 'is-active' : ''}`}
                  onClick={() => onChangeViewMode(v.id)}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </>
        )}

        <button
          type="button"
          className="rz-btn rz-btn-icon"
          onClick={onOpenSearch}
          title="جستجو"
          aria-label="جستجو"
        >
          <Search size={16} />
        </button>

        <button
          type="button"
          className={`rz-btn rz-btn-icon ${widgetVisible ? 'rz-btn-primary' : ''}`}
          onClick={onToggleWidget}
          title={widgetVisible ? 'مخفی کردن ویجت شناور' : 'نمایش ویجت شناور'}
          aria-label={widgetVisible ? 'مخفی کردن ویجت شناور' : 'نمایش ویجت شناور'}
        >
          <LayoutGrid size={16} />
        </button>

        <button
          type="button"
          className="rz-btn rz-btn-icon"
          onClick={onToggleColorMode}
          title={effectiveMode === 'dark' ? 'حالت روشن' : 'حالت تیره'}
          aria-label={effectiveMode === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'}
        >
          {effectiveMode === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <button
          type="button"
          className="rz-btn rz-btn-primary"
          onClick={onOpenQuickAdd}
          title="رویداد جدید (Ctrl+N)"
        >
          <Plus size={16} />
          <span>رویداد جدید</span>
        </button>
      </div>
    </header>
  );
}
