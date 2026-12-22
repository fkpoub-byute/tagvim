import { Copy, Download, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import type { CalendarPreferences } from '../../types/calendar';
import type {
  FontFamilyPreset,
  MotionPreset,
  RadiusPreset,
  ShadowPreset,
  ThemePreset,
  ThemeSettings,
} from '../../types/theme';
import { BUILT_IN_PRESETS, COLOR_PALETTES, VISUAL_STYLES } from '../../core/theme-engine/visualStyles';
import { downloadJsonFile } from '../../core/storage/backup';
import { DEFAULT_THEME_SETTINGS } from '../../core/storage/repository';

interface ThemeStudioViewProps {
  themeSettings: ThemeSettings;
  onUpdateTheme: (next: ThemeSettings) => void;
  preferences: CalendarPreferences;
  onUpdatePreferences: (next: CalendarPreferences) => void;
  customPresets: ThemePreset[];
  onSaveCustomPresets: (next: ThemePreset[]) => void;
  onNotify: (msg: string) => void;
}

export function ThemeStudioView({
  themeSettings,
  onUpdateTheme,
  preferences,
  onUpdatePreferences,
  customPresets,
  onSaveCustomPresets,
  onNotify,
}: ThemeStudioViewProps) {
  const [presetName, setPresetName] = useState('');
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editingPresetName, setEditingPresetName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const updateOverride = <K extends keyof ThemeSettings['overrides']>(
    key: K,
    value: ThemeSettings['overrides'][K]
  ) => {
    onUpdateTheme({
      ...themeSettings,
      overrides: { ...themeSettings.overrides, [key]: value },
    });
  };

  const applyPreset = (preset: ThemePreset) => {
    onUpdateTheme({
      ...themeSettings,
      baseStyle: preset.settings.baseStyle,
      colorMode: preset.settings.colorMode,
      paletteId: preset.settings.paletteId,
      overrides: {
        ...themeSettings.overrides,
        ...preset.settings.overrides,
      },
    });
    onNotify(`پیش‌تنظیم «${preset.name}» اعمال شد.`);
  };

  const handleSavePreset = () => {
    const clean = presetName.trim();
    if (!clean) return;
    const item: ThemePreset = {
      id: `custom_${Date.now().toString(36)}`,
      name: clean,
      settings: {
        baseStyle: themeSettings.baseStyle,
        colorMode: themeSettings.colorMode,
        paletteId: themeSettings.paletteId,
        overrides: { ...themeSettings.overrides },
      },
    };
    onSaveCustomPresets([...customPresets, item]);
    setPresetName('');
    onNotify(`پیش‌تنظیم «${clean}» ذخیره شد.`);
  };

  const handleDuplicatePreset = (preset: ThemePreset) => {
    const copy: ThemePreset = {
      ...preset,
      id: `custom_${Date.now().toString(36)}`,
      isBuiltIn: false,
      name: `${preset.name} (کپی)`,
      settings: {
        ...preset.settings,
        overrides: { ...preset.settings.overrides },
      },
    };
    onSaveCustomPresets([...customPresets, copy]);
  };

  const handleRenameCommit = (id: string) => {
    if (!editingPresetName.trim()) {
      setEditingPresetId(null);
      return;
    }
    onSaveCustomPresets(
      customPresets.map((p) => (p.id === id ? { ...p, name: editingPresetName.trim() } : p))
    );
    setEditingPresetId(null);
  };

  const handleImportPreset = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ThemePreset;
        if (!parsed?.name || !parsed?.settings?.baseStyle) {
          onNotify('فایل پیش‌تنظیم تم نامعتبر است.');
          return;
        }
        onSaveCustomPresets([
          ...customPresets,
          { ...parsed, id: `custom_${Date.now().toString(36)}`, isBuiltIn: false },
        ]);
        onNotify(`پیش‌تنظیم «${parsed.name}» وارد شد.`);
      } catch {
        onNotify('خطا در خواندن فایل پیش‌تنظیم.');
      }
    };
    reader.readAsText(file);
  };

  const allPresets = [...BUILT_IN_PRESETS, ...customPresets];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Visual Style Library — 10 real interactive preview cards */}
      <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700 }}>
              کتابخانه سبک‌های بصری (۱۰ سبک مستقل)
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--rz-text-muted)' }}>
              هر سبک دارای ساختار، شفافیت، سایه، شعاع گوشه و رفتار خاص خود است.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div className="rz-segmented">
              {([
                { id: 'light', label: 'روشن' },
                { id: 'dark', label: 'تیره' },
                { id: 'system', label: 'سیستم' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`rz-seg-btn ${themeSettings.colorMode === m.id ? 'is-active' : ''}`}
                  onClick={() => onUpdateTheme({ ...themeSettings, colorMode: m.id })}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="rz-btn"
              onClick={() => {
                onUpdateTheme(DEFAULT_THEME_SETTINGS);
                onNotify('تنظیمات ظاهر به حالت پیش‌فرض بازگشت.');
              }}
            >
              <RotateCcw size={14} />
              <span>بازنشانی</span>
            </button>
          </div>
        </div>

        <div className="rz-style-cards-grid">
          {VISUAL_STYLES.map((style) => {
            const isSelected = themeSettings.baseStyle === style.id;
            const isDarkPreview =
              themeSettings.colorMode === 'dark' ||
              (themeSettings.colorMode === 'system' && style.defaultMode === 'dark');
            const bg = isDarkPreview ? style.tokens.canvasBgDark : style.tokens.canvasBgLight;
            const card = isDarkPreview ? style.tokens.cardBgDark : style.tokens.cardBgLight;
            const txt = isDarkPreview ? style.tokens.textPrimaryDark : style.tokens.textPrimaryLight;
            const acc = isDarkPreview ? style.tokens.accentDark : style.tokens.accentLight;
            const bdr = isDarkPreview ? style.tokens.borderColorDark : style.tokens.borderColorLight;
            const rad =
              style.tokens.radiusPreset === 'sharp'
                ? 2
                : style.tokens.radiusPreset === 'sm'
                ? 6
                : style.tokens.radiusPreset === 'md'
                ? 10
                : 14;

            return (
              <button
                key={style.id}
                type="button"
                onClick={() =>
                  onUpdateTheme({
                    ...themeSettings,
                    baseStyle: style.id,
                    accessibilityHighContrast: style.id === 'high-contrast',
                    overrides: {
                      ...themeSettings.overrides,
                      surfaceOpacity: undefined,
                      blurPx: undefined,
                      radiusPreset: undefined,
                      shadowPreset: undefined,
                    },
                  })
                }
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  padding: 12,
                  textAlign: 'start',
                  borderRadius: 'var(--rz-radius-card)',
                  border: isSelected ? '2px solid var(--rz-accent)' : '1px solid var(--rz-border)',
                  background: 'var(--rz-card)',
                  cursor: 'pointer',
                  transition: 'transform 140ms var(--rz-ease), border-color 140ms var(--rz-ease)',
                }}
              >
                {/* Realistic miniature calendar preview */}
                <div
                  style={{
                    width: '100%',
                    height: 92,
                    borderRadius: Math.max(2, rad - 2),
                    background: bg,
                    backgroundImage: isDarkPreview
                      ? style.tokens.ambientGradientDark
                      : style.tokens.ambientGradientLight,
                    border: `1px solid ${bdr}`,
                    padding: 8,
                    display: 'grid',
                    gridTemplateColumns: '1fr 0.72fr',
                    gap: 6,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      background: card,
                      opacity: style.supportsGlass ? Math.max(0.55, style.tokens.surfaceOpacity) : 1,
                      border: `1px solid ${bdr}`,
                      borderRadius: Math.max(2, rad - 4),
                      padding: 6,
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      gap: 3,
                      alignContent: 'start',
                    }}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <div
                        key={n}
                        style={{
                          height: 16,
                          borderRadius: style.tokens.radiusPreset === 'sharp' ? 1 : 4,
                          background: n === 3 ? acc : bdr,
                          opacity: n === 3 ? 1 : 0.6,
                        }}
                      />
                    ))}
                  </div>
                  <div
                    style={{
                      background: card,
                      opacity: style.supportsGlass ? Math.max(0.55, style.tokens.surfaceOpacity) : 1,
                      border: `1px solid ${bdr}`,
                      borderRadius: Math.max(2, rad - 4),
                      padding: 6,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ fontSize: '0.82rem', fontWeight: 800, color: acc }} className="tabular-nums">
                      ۱۴۰۵
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <div style={{ height: 5, width: '78%', borderRadius: 2, background: txt, opacity: 0.55 }} />
                      <div style={{ height: 4, width: '54%', borderRadius: 2, background: txt, opacity: 0.28 }} />
                    </div>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{style.nameFa}</span>
                    {isSelected && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--rz-accent)', fontWeight: 700 }}>
                        فعال
                      </span>
                    )}
                  </div>
                  <p style={{ margin: '3px 0 0', fontSize: '0.76rem', color: 'var(--rz-text-muted)', lineHeight: 1.45 }}>
                    {style.descriptionFa}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Colors, Shape, Glass, Shadows */}
      <div className="rz-two-col">
        <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>رنگ و پالت</h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 8 }}>
            {COLOR_PALETTES.map((p) => {
              const active = themeSettings.paletteId === p.id && !themeSettings.overrides.accent;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    onUpdateTheme({
                      ...themeSettings,
                      paletteId: p.id,
                      overrides: { ...themeSettings.overrides, accent: undefined },
                    })
                  }
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 'var(--rz-radius-control)',
                    border: active ? '2px solid var(--rz-accent)' : '1px solid var(--rz-border)',
                    background: 'var(--rz-card)',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                  }}
                >
                  <span style={{ display: 'flex', gap: 2 }}>
                    {p.previewSwatches.map((s) => (
                      <span
                        key={s}
                        style={{ width: 9, height: 14, borderRadius: 2, background: s }}
                      />
                    ))}
                  </span>
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {p.nameFa}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rz-form-grid-2">
            <div>
              <label className="rz-label">رنگ تأکید دلخواه</label>
              <input
                type="color"
                className="rz-input"
                style={{ padding: 4, height: 38, cursor: 'pointer' }}
                value={themeSettings.overrides.accent ?? '#0f766e'}
                onChange={(e) => updateOverride('accent', e.target.value)}
              />
            </div>
            <div>
              <label className="rz-label">رنگ تعطیلات</label>
              <input
                type="color"
                className="rz-input"
                style={{ padding: 4, height: 38, cursor: 'pointer' }}
                value={themeSettings.overrides.holidayColor ?? '#be123c'}
                onChange={(e) => updateOverride('holidayColor', e.target.value)}
              />
            </div>
          </div>

          <div className="rz-form-grid-2">
            <div>
              <label className="rz-label">رنگ پس‌زمینه (اختیاری)</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="color"
                  className="rz-input"
                  style={{ padding: 4, height: 38, cursor: 'pointer' }}
                  value={themeSettings.overrides.background ?? '#eff2f7'}
                  onChange={(e) => updateOverride('background', e.target.value)}
                />
                {themeSettings.overrides.background && (
                  <button
                    type="button"
                    className="rz-btn"
                    onClick={() => updateOverride('background', undefined)}
                  >
                    حذف
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="rz-label">رنگ سطوح (اختیاری)</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="color"
                  className="rz-input"
                  style={{ padding: 4, height: 38, cursor: 'pointer' }}
                  value={themeSettings.overrides.surface ?? '#ffffff'}
                  onChange={(e) => updateOverride('surface', e.target.value)}
                />
                {themeSettings.overrides.surface && (
                  <button
                    type="button"
                    className="rz-btn"
                    onClick={() => updateOverride('surface', undefined)}
                  >
                    حذف
                  </button>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontSize: '0.85rem' }}>تقویت کنتراست متون فرعی</span>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(themeSettings.overrides.contrastBoost)}
              className={`rz-toggle ${themeSettings.overrides.contrastBoost ? 'is-on' : ''}`}
              onClick={() =>
                updateOverride('contrastBoost', !themeSettings.overrides.contrastBoost)
              }
            >
              <span className="rz-toggle-thumb" />
            </button>
          </div>
        </section>

        <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>فرم، شیشه و سایه</h3>

          <div>
            <label className="rz-label">انحنای گوشه‌ها</label>
            <div className="rz-segmented" style={{ width: '100%', justifyContent: 'space-between' }}>
              {([
                { id: 'sharp', label: 'هندسی' },
                { id: 'sm', label: 'کم' },
                { id: 'md', label: 'متوسط' },
                { id: 'lg', label: 'زیاد' },
                { id: 'pill', label: 'کپسولی' },
              ] as Array<{ id: RadiusPreset; label: string }>).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`rz-seg-btn ${
                    (themeSettings.overrides.radiusPreset ?? 'md') === r.id ? 'is-active' : ''
                  }`}
                  style={{ flex: 1 }}
                  onClick={() => updateOverride('radiusPreset', r.id)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="rz-label">شدت سایه</label>
            <div className="rz-segmented" style={{ width: '100%', justifyContent: 'space-between' }}>
              {([
                { id: 'none', label: 'بدون' },
                { id: 'subtle', label: 'ملایم' },
                { id: 'medium', label: 'متوسط' },
                { id: 'deep', label: 'عمیق' },
              ] as Array<{ id: ShadowPreset; label: string }>).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`rz-seg-btn ${
                    (themeSettings.overrides.shadowPreset ?? 'subtle') === s.id ? 'is-active' : ''
                  }`}
                  style={{ flex: 1 }}
                  onClick={() => updateOverride('shadowPreset', s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
              <label className="rz-label">شفافیت سطوح</label>
              <span className="tabular-nums">{Math.round((themeSettings.overrides.surfaceOpacity ?? 0.86) * 100)}%</span>
            </div>
            <input
              type="range"
              className="rz-range"
              min={0.2}
              max={1}
              step={0.02}
              value={themeSettings.overrides.surfaceOpacity ?? 0.86}
              onChange={(e) => updateOverride('surfaceOpacity', Number(e.target.value))}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
              <label className="rz-label">شدت بلور شیشه</label>
              <span className="tabular-nums">{themeSettings.overrides.blurPx ?? 14}px</span>
            </div>
            <input
              type="range"
              className="rz-range"
              min={0}
              max={34}
              step={1}
              value={themeSettings.overrides.blurPx ?? 14}
              onChange={(e) => updateOverride('blurPx', Number(e.target.value))}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
              <label className="rz-label">شدت حاشیه</label>
              <span className="tabular-nums">{Math.round((themeSettings.overrides.borderIntensity ?? 0.6) * 100)}%</span>
            </div>
            <input
              type="range"
              className="rz-range"
              min={0.1}
              max={1}
              step={0.05}
              value={themeSettings.overrides.borderIntensity ?? 0.6}
              onChange={(e) => updateOverride('borderIntensity', Number(e.target.value))}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
              <label className="rz-label">درخشش لبه شیشه</label>
              <span className="tabular-nums">{Math.round((themeSettings.overrides.highlightIntensity ?? 0.5) * 100)}%</span>
            </div>
            <input
              type="range"
              className="rz-range"
              min={0}
              max={1}
              step={0.05}
              value={themeSettings.overrides.highlightIntensity ?? 0.5}
              onChange={(e) => updateOverride('highlightIntensity', Number(e.target.value))}
            />
          </div>
        </section>
      </div>

      {/* Typography & Motion */}
      <section className="rz-surface rz-calendar-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <div>
          <label className="rz-label" htmlFor="ts-font">فونت فارسی</label>
          <select
            id="ts-font"
            className="rz-select"
            value={themeSettings.overrides.fontFamily ?? 'vazirmatn'}
            onChange={(e) => updateOverride('fontFamily', e.target.value as FontFamilyPreset)}
          >
            <option value="vazirmatn">وزیرمتن (آفلاین و پیشنهادی)</option>
            <option value="system-persian">فونت سیستم ویندوز</option>
            <option value="classic-naskh">نسخ / کلاسیک</option>
            <option value="mono-clean">تایپوگرافی دقیق عددی</option>
          </select>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
            <label className="rz-label">مقیاس اندازه متن</label>
            <span className="tabular-nums">{Math.round((themeSettings.overrides.fontSizeScale ?? 1) * 100)}%</span>
          </div>
          <input
            type="range"
            className="rz-range"
            min={0.85}
            max={1.2}
            step={0.05}
            value={themeSettings.overrides.fontSizeScale ?? 1}
            onChange={(e) => updateOverride('fontSizeScale', Number(e.target.value))}
          />
        </div>

        <div>
          <label className="rz-label">نمایش اعداد</label>
          <div className="rz-segmented" style={{ width: '100%' }}>
            <button
              type="button"
              className={`rz-seg-btn ${preferences.numerals === 'fa' ? 'is-active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => onUpdatePreferences({ ...preferences, numerals: 'fa' })}
            >
              فارسی (۱۲۳)
            </button>
            <button
              type="button"
              className={`rz-seg-btn ${preferences.numerals === 'latn' ? 'is-active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => onUpdatePreferences({ ...preferences, numerals: 'latn' })}
            >
              لاتین (123)
            </button>
          </div>
        </div>

        <div>
          <label className="rz-label">سرعت و میزان حرکت</label>
          <div className="rz-segmented" style={{ width: '100%' }}>
            {([
              { id: 'reduced', label: 'کاهش‌یافته' },
              { id: 'standard', label: 'استاندارد' },
              { id: 'smooth', label: 'نرم' },
            ] as Array<{ id: MotionPreset; label: string }>).map((m) => (
              <button
                key={m.id}
                type="button"
                className={`rz-seg-btn ${
                  (themeSettings.overrides.motionPreset ?? 'standard') === m.id ? 'is-active' : ''
                }`}
                style={{ flex: 1 }}
                onClick={() => updateOverride('motionPreset', m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Presets Manager */}
      <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>پیش‌تنظیم‌های ذخیره شده</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="rz-input"
              placeholder="نام پیش‌تنظیم جدید..."
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              style={{ width: 200 }}
            />
            <button type="button" className="rz-btn rz-btn-primary" onClick={handleSavePreset}>
              <Save size={14} />
              <span>ذخیره فعلی</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportPreset(f);
                e.target.value = '';
              }}
            />
            <button type="button" className="rz-btn" onClick={() => fileRef.current?.click()}>
              <Upload size={14} />
              <span>ورود JSON</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
          {allPresets.map((p) => (
            <div
              key={p.id}
              style={{
                padding: 12,
                borderRadius: 'var(--rz-radius-control)',
                border: '1px solid var(--rz-border)',
                background: 'var(--rz-card)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {editingPresetId === p.id ? (
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="rz-input"
                    value={editingPresetName}
                    onChange={(e) => setEditingPresetName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleRenameCommit(p.id)}
                    autoFocus
                  />
                  <button type="button" className="rz-btn" onClick={() => handleRenameCommit(p.id)}>
                    ثبت
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{p.name}</span>
                  <span className="rz-meta-line" style={{ fontSize: '0.7rem' }}>
                    {p.isBuiltIn ? 'آماده' : 'شخصی'}
                  </span>
                </div>
              )}
              {p.description && (
                <div style={{ fontSize: '0.76rem', color: 'var(--rz-text-muted)' }}>{p.description}</div>
              )}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
                <button type="button" className="rz-btn rz-btn-primary" style={{ minHeight: 30, padding: '4px 10px', fontSize: '0.76rem' }} onClick={() => applyPreset(p)}>
                  اعمال
                </button>
                <button type="button" className="rz-btn" style={{ minHeight: 30, padding: '4px 8px' }} onClick={() => handleDuplicatePreset(p)} title="کپی">
                  <Copy size={13} />
                </button>
                <button
                  type="button"
                  className="rz-btn"
                  style={{ minHeight: 30, padding: '4px 8px' }}
                  onClick={() => downloadJsonFile(`rooz-preset-${p.id}.json`, p)}
                  title="خروجی JSON"
                >
                  <Download size={13} />
                </button>
                {!p.isBuiltIn && (
                  <>
                    <button
                      type="button"
                      className="rz-btn"
                      style={{ minHeight: 30, padding: '4px 8px', fontSize: '0.74rem' }}
                      onClick={() => {
                        setEditingPresetId(p.id);
                        setEditingPresetName(p.name);
                      }}
                    >
                      تغییر نام
                    </button>
                    <button
                      type="button"
                      className="rz-btn rz-btn-danger"
                      style={{ minHeight: 30, padding: '4px 8px' }}
                      onClick={() => onSaveCustomPresets(customPresets.filter((x) => x.id !== p.id))}
                      title="حذف"
                    >
                      <Trash2 size={13} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
