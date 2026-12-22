import { Check, Copy, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import type { CalendarEvent, CalendarPreferences, CanonicalDate } from '../../types/calendar';
import type {
  RadiusPreset,
  ResolvedTheme,
  ShadowPreset,
  VisualStyleId,
  WidgetSettings,
  WidgetThemeFollowMode,
} from '../../types/theme';
import { COLOR_PALETTES, VISUAL_STYLES } from '../../core/theme-engine/visualStyles';
import { getStandaloneWidgetUrl, isTauriEnvironment } from '../../services/windowBridge';
import { FloatingWidget } from './FloatingWidget';

interface WidgetStudioViewProps {
  widgetSettings: WidgetSettings;
  onUpdateWidget: (next: WidgetSettings) => void;
  widgetResolvedTheme: ResolvedTheme;
  todayCanonical: CanonicalDate;
  selectedDate: CanonicalDate;
  onSelectDate: (date: CanonicalDate) => void;
  events: CalendarEvent[];
  preferences: CalendarPreferences;
  onOpenQuickAdd: (date: CanonicalDate) => void;
  onNotify: (msg: string) => void;
}

const WALLPAPERS: Array<{ id: WidgetSettings['wallpaperPreview']; label: string }> = [
  { id: 'dusk', label: 'غروب' },
  { id: 'frost', label: 'یخی روشن' },
  { id: 'emerald', label: 'جنگل زمرد' },
  { id: 'midnight', label: 'شب تاریک' },
  { id: 'paper', label: 'کاغذ روشن' },
  { id: 'sunset', label: 'افق نارنجی' },
];

export function WidgetStudioView({
  widgetSettings,
  onUpdateWidget,
  widgetResolvedTheme,
  todayCanonical,
  selectedDate,
  onSelectDate,
  events,
  preferences,
  onOpenQuickAdd,
  onNotify,
}: WidgetStudioViewProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const tauriMode = isTauriEnvironment();
  const standaloneUrl = getStandaloneWidgetUrl();

  const handleCopyStandaloneUrl = async () => {
    try {
      await navigator.clipboard.writeText(standaloneUrl);
      setCopiedUrl(true);
      onNotify('لینک پنجره مستقل ویجت کپی شد.');
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      onNotify(`آدرس ویجت مستقل: ${standaloneUrl}`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Live preview desktop canvas */}
      <div
        className={`rz-wallpaper-${widgetSettings.wallpaperPreview}`}
        style={{
          borderRadius: 'var(--rz-radius-panel)',
          border: '1px solid var(--rz-border-strong)',
          minHeight: 420,
          padding: 24,
          display: 'grid',
          placeItems: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <FloatingWidget
          widgetSettings={widgetSettings}
          onUpdateWidget={onUpdateWidget}
          resolvedTheme={widgetResolvedTheme}
          todayCanonical={todayCanonical}
          selectedDate={selectedDate}
          onSelectDate={onSelectDate}
          events={events}
          preferences={preferences}
          onOpenQuickAdd={onOpenQuickAdd}
          variant="embedded"
        />

        {/* Wallpaper selector overlay */}
        <div
          style={{
            position: 'absolute',
            bottom: 12,
            insetInlineStart: 12,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 4,
            padding: 4,
            borderRadius: 10,
            background: 'rgba(10, 14, 24, 0.58)',
            backdropFilter: 'blur(10px)',
          }}
        >
          {WALLPAPERS.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => onUpdateWidget({ ...widgetSettings, wallpaperPreview: w.id })}
              style={{
                border: 'none',
                borderRadius: 7,
                padding: '4px 9px',
                fontSize: '0.73rem',
                cursor: 'pointer',
                background:
                  widgetSettings.wallpaperPreview === w.id
                    ? 'rgba(255,255,255,0.92)'
                    : 'transparent',
                color: widgetSettings.wallpaperPreview === w.id ? '#0f172a' : '#f1f5f9',
                fontWeight: widgetSettings.wallpaperPreview === w.id ? 700 : 500,
              }}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="rz-two-col">
        <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>رفتار و حالت نمایش</h3>
            <button
              type="button"
              className={`rz-btn ${widgetSettings.visible ? 'rz-btn-primary' : ''}`}
              onClick={() => onUpdateWidget({ ...widgetSettings, visible: !widgetSettings.visible })}
            >
              {widgetSettings.visible ? <EyeOff size={15} /> : <Eye size={15} />}
              <span>{widgetSettings.visible ? 'مخفی کردن ویجت شناور' : 'نمایش ویجت شناور'}</span>
            </button>
          </div>

          <div>
            <label className="rz-label">حالت نمایش ویجت</label>
            <div className="rz-segmented" style={{ width: '100%' }}>
              {([
                { id: 'compact', label: 'فشرده' },
                { id: 'mini-calendar', label: 'تقویم کوچک' },
                { id: 'agenda', label: 'برنامه' },
                { id: 'expanded', label: 'گسترده' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  style={{ flex: 1 }}
                  className={`rz-seg-btn ${widgetSettings.displayMode === m.id ? 'is-active' : ''}`}
                  onClick={() => onUpdateWidget({ ...widgetSettings, displayMode: m.id })}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="rz-label" htmlFor="w-follow">سیاست تم ویجت</label>
            <select
              id="w-follow"
              className="rz-select"
              value={widgetSettings.themeFollowMode}
              onChange={(e) =>
                onUpdateWidget({
                  ...widgetSettings,
                  themeFollowMode: e.target.value as WidgetThemeFollowMode,
                })
              }
            >
              <option value="follow-app">پیروی کامل از تم برنامه اصلی</option>
              <option value="follow-seasonal">سبک مستقل ویجت + پیروی از تم فصلی</option>
              <option value="independent">تم کاملاً مستقل ویجت</option>
              <option value="no-seasonal">بدون تغییر فصلی در ویجت</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem' }}>همیشه روی سایر پنجره‌ها (Always on Top)</span>
            <button
              type="button"
              role="switch"
              aria-checked={widgetSettings.alwaysOnTop}
              className={`rz-toggle ${widgetSettings.alwaysOnTop ? 'is-on' : ''}`}
              onClick={() =>
                onUpdateWidget({ ...widgetSettings, alwaysOnTop: !widgetSettings.alwaysOnTop })
              }
            >
              <span className="rz-toggle-thumb" />
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem' }}>تزئینات فصلی در ویجت</span>
            <button
              type="button"
              role="switch"
              aria-checked={widgetSettings.enableDecorations}
              className={`rz-toggle ${widgetSettings.enableDecorations ? 'is-on' : ''}`}
              onClick={() =>
                onUpdateWidget({
                  ...widgetSettings,
                  enableDecorations: !widgetSettings.enableDecorations,
                })
              }
            >
              <span className="rz-toggle-thumb" />
            </button>
          </div>
        </section>

        <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>ظاهر مستقل ویجت</h3>

          <div className="rz-form-grid-2">
            <div>
              <label className="rz-label" htmlFor="w-style">سبک بصری ویجت</label>
              <select
                id="w-style"
                className="rz-select"
                value={widgetSettings.independentStyle}
                onChange={(e) =>
                  onUpdateWidget({
                    ...widgetSettings,
                    independentStyle: e.target.value as VisualStyleId,
                  })
                }
              >
                {VISUAL_STYLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameFa}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="rz-label" htmlFor="w-pal">پالت ویجت</label>
              <select
                id="w-pal"
                className="rz-select"
                value={widgetSettings.independentPaletteId}
                onChange={(e) =>
                  onUpdateWidget({ ...widgetSettings, independentPaletteId: e.target.value })
                }
              >
                {COLOR_PALETTES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameFa}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rz-form-grid-2">
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                <label className="rz-label">شفافیت</label>
                <span className="tabular-nums">{Math.round(widgetSettings.independentOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                className="rz-range"
                min={0.18}
                max={1}
                step={0.02}
                value={widgetSettings.independentOpacity}
                onChange={(e) =>
                  onUpdateWidget({ ...widgetSettings, independentOpacity: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                <label className="rz-label">بلور پس‌زمینه</label>
                <span className="tabular-nums">{widgetSettings.independentBlurPx}px</span>
              </div>
              <input
                type="range"
                className="rz-range"
                min={0}
                max={32}
                step={1}
                value={widgetSettings.independentBlurPx}
                onChange={(e) =>
                  onUpdateWidget({ ...widgetSettings, independentBlurPx: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div className="rz-form-grid-2">
            <div>
              <label className="rz-label" htmlFor="w-rad">گوشه‌ها</label>
              <select
                id="w-rad"
                className="rz-select"
                value={widgetSettings.independentRadius}
                onChange={(e) =>
                  onUpdateWidget({ ...widgetSettings, independentRadius: e.target.value as RadiusPreset })
                }
              >
                <option value="sharp">هندسی</option>
                <option value="sm">کم</option>
                <option value="md">متوسط</option>
                <option value="lg">زیاد</option>
                <option value="pill">کپسولی</option>
              </select>
            </div>
            <div>
              <label className="rz-label" htmlFor="w-shd">سایه</label>
              <select
                id="w-shd"
                className="rz-select"
                value={widgetSettings.independentShadow}
                onChange={(e) =>
                  onUpdateWidget({ ...widgetSettings, independentShadow: e.target.value as ShadowPreset })
                }
              >
                <option value="none">بدون سایه</option>
                <option value="subtle">ملایم</option>
                <option value="medium">متوسط</option>
                <option value="deep">عمیق</option>
              </select>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
              <label className="rz-label">مقیاس فونت ویجت</label>
              <span className="tabular-nums">{Math.round(widgetSettings.independentFontScale * 100)}%</span>
            </div>
            <input
              type="range"
              className="rz-range"
              min={0.85}
              max={1.2}
              step={0.05}
              value={widgetSettings.independentFontScale}
              onChange={(e) =>
                onUpdateWidget({ ...widgetSettings, independentFontScale: Number(e.target.value) })
              }
            />
          </div>
        </section>
      </div>

      {/* Honest Native Tauri 2 Integration Status */}
      <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700 }}>
          اجرای مستقل دسکتاپ (Tauri 2 برای ویندوز ۱۰ و ۱۱)
        </h3>
        <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--rz-text-muted)', lineHeight: 1.6 }}>
          {tauriMode
            ? 'برنامه هم‌اکنون در محیط بومی Tauri اجرا می‌شود و پنجره مستقل ویجت و System Tray فعال هستند.'
            : 'در پیش‌نمایش مرورگر، ویجت شناور درون همین صفحه و با همگام‌سازی BroadcastChannel برای آدرس مستقل کار می‌کند. قابلیت‌های بومی ویندوز (پنجره جداگانه شفاف دسکتاپ، System Tray، اجرای خودکار هنگام روشن شدن و کلید میانبر سراسری) در پوشه src-tauri/ پیکربندی شده‌اند و پس از بیلد با Tauri روی ویندوز فعال می‌شوند.'}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="rz-btn" onClick={handleCopyStandaloneUrl}>
            {copiedUrl ? <Check size={14} /> : <Copy size={14} />}
            <span>کپی آدرس مستقل ویجت (?window=widget)</span>
          </button>
          <span className="rz-meta-line" style={{ fontSize: '0.75rem' }}>
            موقعیت فعلی ذخیره شده: ({widgetSettings.position.x}، {widgetSettings.position.y})
          </span>
        </div>
      </section>
    </div>
  );
}
