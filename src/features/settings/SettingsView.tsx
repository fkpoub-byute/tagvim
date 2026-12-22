import { Bell, Download, Upload } from 'lucide-react';
import { useRef } from 'react';
import type {
  AppBackupPayload,
  CalendarEvent,
  CalendarPreferences,
  CountdownItem,
  HolidayCategory,
} from '../../types/calendar';
import type { ThemePreset, ThemeSettings, WidgetSettings } from '../../types/theme';
import { SUPPORTED_TIMEZONES } from '../../core/calendar/timezone';
import { HOLIDAY_CATEGORY_LABELS, HOLIDAY_DATASET_VERSION } from '../../data/holidays/iranHolidays';
import {
  createBackupPayload,
  downloadJsonFile,
  validateBackupJson,
} from '../../core/storage/backup';
import {
  requestNotificationPermission,
  triggerBrowserNotification,
} from '../../core/notifications/reminderService';

interface SettingsViewProps {
  preferences: CalendarPreferences;
  onUpdatePreferences: (next: CalendarPreferences) => void;
  themeSettings: ThemeSettings;
  onUpdateTheme: (next: ThemeSettings) => void;
  widgetSettings: WidgetSettings;
  events: CalendarEvent[];
  countdowns: CountdownItem[];
  customPresets: ThemePreset[];
  onRestoreBackup: (payload: AppBackupPayload) => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  preferences,
  onUpdatePreferences,
  themeSettings,
  onUpdateTheme,
  widgetSettings,
  events,
  countdowns,
  customPresets,
  onRestoreBackup,
  onNotify,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleHolidayCat = (cat: HolidayCategory) => {
    onUpdatePreferences({
      ...preferences,
      enabledHolidayCategories: {
        ...preferences.enabledHolidayCategories,
        [cat]: !preferences.enabledHolidayCategories[cat],
      },
    });
  };

  const handleExport = () => {
    const payload = createBackupPayload({
      events,
      countdowns,
      preferences,
      themeSettings,
      widgetSettings,
      customPresets,
    });
    const stamp = new Date().toISOString().slice(0, 10);
    downloadJsonFile(`rooz-backup-${stamp}.json`, payload);
    onNotify('فایل پشتیبان JSON با موفقیت ایجاد شد.');
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const check = validateBackupJson(String(reader.result));
      if (!check.valid || !check.payload) {
        onNotify(check.error ?? 'فایل پشتیبان نامعتبر است.');
        return;
      }
      onRestoreBackup(check.payload);
      onNotify(`پشتیبان با ${check.payload.events.length} رویداد بازیابی شد.`);
    };
    reader.readAsText(file);
  };

  const handleTestNotification = async () => {
    const perm = await requestNotificationPermission();
    if (perm === 'granted') {
      triggerBrowserNotification('آزمایش اعلان روز (ROOZ)', 'سیستم یادآور به درستی فعال است.');
      onNotify('اعلان آزمایشی ارسال شد.');
    } else if (perm === 'unsupported') {
      onNotify('مرورگر فعلی از اعلان بومی پشتیبانی نمی‌کند.');
    } else {
      onNotify('دسترسی نمایش اعلان توسط مرورگر مسدود شده است.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 960 }}>
      {/* Calendar & Timezone */}
      <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>تقویم و منطقه زمانی</h2>

        <div className="rz-form-grid-2">
          <div>
            <label className="rz-label" htmlFor="st-tz">منطقه زمانی</label>
            <select
              id="st-tz"
              className="rz-select"
              value={preferences.timezone}
              onChange={(e) => onUpdatePreferences({ ...preferences, timezone: e.target.value })}
            >
              {SUPPORTED_TIMEZONES.map((tz) => (
                <option key={tz.id} value={tz.id}>
                  {tz.labelFa}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="rz-label" htmlFor="st-hijri-conv">روش محاسبه هجری قمری</label>
            <select
              id="st-hijri-conv"
              className="rz-select"
              value={preferences.hijriConvention}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  hijriConvention: e.target.value as CalendarPreferences['hijriConvention'],
                })
              }
            >
              <option value="astronomical">ام‌القری (نجومی محاسباتی)</option>
              <option value="civil">قراردادی جدولی (Tabular Civil)</option>
            </select>
          </div>
        </div>

        <div className="rz-form-grid-2">
          <div>
            <label className="rz-label" htmlFor="st-hijri-off">تنظیم اختلاف روز قمری (رویت هلال)</label>
            <select
              id="st-hijri-off"
              className="rz-select"
              value={preferences.hijriOffset}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  hijriOffset: Number(e.target.value) as CalendarPreferences['hijriOffset'],
                })
              }
            >
              <option value={-2}>۲ روز عقب‌تر</option>
              <option value={-1}>۱ روز عقب‌تر</option>
              <option value={0}>بدون تغییر (۰)</option>
              <option value={1}>۱ روز جلوتر</option>
              <option value={2}>۲ روز جلوتر</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'end' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem' }}>نمایش شماره هفته شمسی</span>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.showWeekNumbers}
                className={`rz-toggle ${preferences.showWeekNumbers ? 'is-on' : ''}`}
                onClick={() =>
                  onUpdatePreferences({
                    ...preferences,
                    showWeekNumbers: !preferences.showWeekNumbers,
                  })
                }
              >
                <span className="rz-toggle-thumb" />
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem' }}>چیدمان فشرده سلول‌ها</span>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.compactDensity}
                className={`rz-toggle ${preferences.compactDensity ? 'is-on' : ''}`}
                onClick={() =>
                  onUpdatePreferences({
                    ...preferences,
                    compactDensity: !preferences.compactDensity,
                  })
                }
              >
                <span className="rz-toggle-thumb" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Holiday categories */}
      <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>دسته‌های مناسبت و تعطیلات</h2>
          <span className="rz-meta-line tabular-nums">نسخه پایگاه آفلاین: {HOLIDAY_DATASET_VERSION}</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
          {(Object.keys(HOLIDAY_CATEGORY_LABELS) as HolidayCategory[]).map((cat) => (
            <div key={cat} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: 'var(--rz-radius-control)', border: '1px solid var(--rz-border)' }}>
              <span style={{ fontSize: '0.85rem' }}>{HOLIDAY_CATEGORY_LABELS[cat]}</span>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.enabledHolidayCategories[cat]}
                className={`rz-toggle ${preferences.enabledHolidayCategories[cat] ? 'is-on' : ''}`}
                onClick={() => toggleHolidayCat(cat)}
              >
                <span className="rz-toggle-thumb" />
              </button>
            </div>
          ))}
        </div>
        <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--rz-text-muted)' }}>
          توجه: مناسبت‌های هجری قمری بر اساس الگوریتم محاسباتی نمایش داده می‌شوند و با برچسب «محاسباتی» متمایز شده‌اند تا با اعلام رسمی رویت هلال اشتباه گرفته نشوند.
        </p>
      </section>

      {/* Accessibility & Desktop behavior */}
      <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>دسترسی‌پذیری، اعلان و ویندوز</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem' }}>حالت کنتراست بالا (Accessible)</span>
            <button
              type="button"
              role="switch"
              aria-checked={themeSettings.accessibilityHighContrast}
              className={`rz-toggle ${themeSettings.accessibilityHighContrast ? 'is-on' : ''}`}
              onClick={() =>
                onUpdateTheme({
                  ...themeSettings,
                  accessibilityHighContrast: !themeSettings.accessibilityHighContrast,
                })
              }
            >
              <span className="rz-toggle-thumb" />
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem' }}>نگه داشتن ویجت پس از بستن پنجره اصلی</span>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.closeMainKeepsWidget}
              className={`rz-toggle ${preferences.closeMainKeepsWidget ? 'is-on' : ''}`}
              onClick={() =>
                onUpdatePreferences({
                  ...preferences,
                  closeMainKeepsWidget: !preferences.closeMainKeepsWidget,
                })
              }
            >
              <span className="rz-toggle-thumb" />
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem' }}>اجرا هنگام روشن شدن ویندوز (Tauri)</span>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.launchAtStartup}
              className={`rz-toggle ${preferences.launchAtStartup ? 'is-on' : ''}`}
              onClick={() =>
                onUpdatePreferences({
                  ...preferences,
                  launchAtStartup: !preferences.launchAtStartup,
                })
              }
            >
              <span className="rz-toggle-thumb" />
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem' }}>یادآور و اعلان‌ها</span>
            <button type="button" className="rz-btn" onClick={handleTestNotification}>
              <Bell size={14} />
              <span>آزمایش اعلان</span>
            </button>
          </div>
        </div>
      </section>

      {/* Data Backup & Restore */}
      <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>مدیریت داده‌ها و پشتیبان‌گیری</h2>
        <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--rz-text-muted)' }}>
          تمام اطلاعات به‌صورت آفلاین روی دستگاه شما ذخیره می‌شود. خروجی و بازیابی JSON دارای بررسی سلامت ساختار است تا داده‌ها هرگز بدون بررسی از بین نروند.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="rz-btn rz-btn-primary" onClick={handleExport}>
            <Download size={15} />
            <span>خروجی پشتیبان (JSON)</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportFile(f);
              e.target.value = '';
            }}
          />
          <button type="button" className="rz-btn" onClick={() => fileInputRef.current?.click()}>
            <Upload size={15} />
            <span>بازیابی از فایل JSON</span>
          </button>
        </div>
      </section>
    </div>
  );
}
