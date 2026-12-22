import { Eye, Sparkles } from 'lucide-react';
import type { CalendarPreferences, CanonicalDate } from '../../types/calendar';
import type { ResolvedTheme, SeasonalThemeDefinition, ThemeSettings } from '../../types/theme';
import { SEASONAL_THEMES } from '../../core/seasonal-engine/seasonalThemes';
import { getUpcomingSeasonalPreview } from '../../core/seasonal-engine/scheduler';
import { getMonthLabel } from '../../core/calendar/converter';
import { formatNumber } from '../../core/calendar/format';

interface SeasonalThemesViewProps {
  themeSettings: ThemeSettings;
  resolvedTheme: ResolvedTheme;
  todayCanonical: CanonicalDate;
  preferences: CalendarPreferences;
  onUpdateTheme: (next: ThemeSettings) => void;
  onNotify: (msg: string) => void;
}

export function SeasonalThemesView({
  themeSettings,
  resolvedTheme,
  todayCanonical,
  preferences,
  onUpdateTheme,
  onNotify,
}: SeasonalThemesViewProps) {
  const upcoming = getUpcomingSeasonalPreview(
    todayCanonical,
    themeSettings.disabledSeasonIds,
    60,
    preferences.hijriConvention,
    preferences.hijriOffset
  );

  const toggleSeasonEnabled = (season: SeasonalThemeDefinition) => {
    const isDisabled = themeSettings.disabledSeasonIds.includes(season.id);
    const nextDisabled = isDisabled
      ? themeSettings.disabledSeasonIds.filter((id) => id !== season.id)
      : [...themeSettings.disabledSeasonIds, season.id];
    onUpdateTheme({ ...themeSettings, disabledSeasonIds: nextDisabled });
  };

  const formatDateRange = (s: SeasonalThemeDefinition) => {
    const r = s.dateRange;
    const calLabel = r.calendar === 'jalali' ? 'شمسی' : r.calendar === 'hijri' ? 'قمری' : 'میلادی';
    const sm = getMonthLabel(r.startMonth, r.calendar);
    const em = getMonthLabel(r.endMonth, r.calendar);
    if (r.startMonth === r.endMonth && r.startDay === r.endDay) {
      return `${formatNumber(r.startDay, preferences.numerals)} ${sm} (${calLabel})`;
    }
    return `${formatNumber(r.startDay, preferences.numerals)} ${sm} تا ${formatNumber(r.endDay, preferences.numerals)} ${em} (${calLabel})`;
  };

  const groups: Array<{ id: SeasonalThemeDefinition['group']; title: string }> = [
    { id: 'iranian', title: 'مناسبت‌های ایرانی' },
    { id: 'international', title: 'مناسبت‌های بین‌المللی' },
    { id: 'personal', title: 'تم‌های قابل اتصال به رویدادهای شخصی' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Engine Controls */}
      <section className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700 }}>
              موتور تم‌های فصلی و مناسبتی
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--rz-text-muted)' }}>
              تم فصلی فقط پالت و تزئینات را روی سبک بصری انتخاب‌شده شما می‌نشاند و سبک پایه را بازنویسی نمی‌کند.
            </p>
          </div>
          <div className="rz-segmented">
            {([
              { id: 'auto', label: 'خودکار' },
              { id: 'manual', label: 'دستی' },
              { id: 'disabled', label: 'غیرفعال' },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                className={`rz-seg-btn ${themeSettings.seasonalMode === m.id ? 'is-active' : ''}`}
                onClick={() => onUpdateTheme({ ...themeSettings, seasonalMode: m.id })}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.85rem' }}>تزئینات ظریف مناسبتی</span>
            <button
              type="button"
              role="switch"
              aria-checked={themeSettings.enableSeasonalDecorations}
              className={`rz-toggle ${themeSettings.enableSeasonalDecorations ? 'is-on' : ''}`}
              onClick={() =>
                onUpdateTheme({
                  ...themeSettings,
                  enableSeasonalDecorations: !themeSettings.enableSeasonalDecorations,
                })
              }
            >
              <span className="rz-toggle-thumb" />
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.85rem' }}>حرکت بسیار آرام تزئینات</span>
            <button
              type="button"
              role="switch"
              aria-checked={themeSettings.enableAnimatedDecorations}
              className={`rz-toggle ${themeSettings.enableAnimatedDecorations ? 'is-on' : ''}`}
              onClick={() =>
                onUpdateTheme({
                  ...themeSettings,
                  enableAnimatedDecorations: !themeSettings.enableAnimatedDecorations,
                })
              }
            >
              <span className="rz-toggle-thumb" />
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.85rem' }}>تم متصل به رویدادهای شخصی</span>
            <button
              type="button"
              role="switch"
              aria-checked={themeSettings.enableEventThemes}
              className={`rz-toggle ${themeSettings.enableEventThemes ? 'is-on' : ''}`}
              onClick={() =>
                onUpdateTheme({
                  ...themeSettings,
                  enableEventThemes: !themeSettings.enableEventThemes,
                })
              }
            >
              <span className="rz-toggle-thumb" />
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.85rem' }}>اولویت رنگ کاربر بر تم فصلی</span>
            <button
              type="button"
              role="switch"
              aria-checked={themeSettings.userOverridesBeatSeasonal}
              className={`rz-toggle ${themeSettings.userOverridesBeatSeasonal ? 'is-on' : ''}`}
              onClick={() =>
                onUpdateTheme({
                  ...themeSettings,
                  userOverridesBeatSeasonal: !themeSettings.userOverridesBeatSeasonal,
                })
              }
            >
              <span className="rz-toggle-thumb" />
            </button>
          </div>
        </div>

        {(resolvedTheme.activeSeason || upcoming) && (
          <div className="rz-meta-line" style={{ paddingTop: 6, borderTop: '1px solid var(--rz-border)' }}>
            <Sparkles size={14} style={{ color: 'var(--rz-accent)' }} />
            {resolvedTheme.activeSeason ? (
              <span>
                تم فعال کنونی: <strong>{resolvedTheme.activeSeason.nameFa}</strong> ({resolvedTheme.activeSeasonReason})
              </span>
            ) : upcoming ? (
              <span>
                مناسبت بعدی: <strong>{upcoming.season.nameFa}</strong> در{' '}
                {formatNumber(upcoming.daysUntil, preferences.numerals)} روز آینده
              </span>
            ) : null}
            {themeSettings.seasonalMode === 'manual' && themeSettings.manualSeasonId && (
              <button
                type="button"
                className="rz-btn"
                style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.75rem', marginInlineStart: 'auto' }}
                onClick={() => onUpdateTheme({ ...themeSettings, seasonalMode: 'auto', manualSeasonId: null })}
              >
                بازگشت به حالت خودکار
              </button>
            )}
          </div>
        )}
      </section>

      {groups.map((grp) => {
        const list = SEASONAL_THEMES.filter((t) => t.group === grp.id);
        return (
          <section key={grp.id} className="rz-surface rz-calendar-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>{grp.title}</h3>
            <div className="rz-style-cards-grid">
              {list.map((season) => {
                const isActive = resolvedTheme.activeSeason?.id === season.id;
                const isDisabled = themeSettings.disabledSeasonIds.includes(season.id);
                return (
                  <div
                    key={season.id}
                    style={{
                      padding: 13,
                      borderRadius: 'var(--rz-radius-card)',
                      border: isActive ? '2px solid var(--rz-accent)' : '1px solid var(--rz-border)',
                      background: 'var(--rz-card)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        height: 44,
                        borderRadius: 8,
                        background: season.palette.canvasTintDark,
                        backgroundImage: season.palette.ambientDark,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0 10px',
                      }}
                    >
                      <span style={{ color: '#fff', fontWeight: 700, fontSize: '0.9rem' }}>
                        {season.nameFa}
                      </span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <span style={{ width: 12, height: 12, borderRadius: '50%', background: season.palette.accentDark }} />
                        <span style={{ width: 12, height: 12, borderRadius: '50%', background: season.palette.holiday }} />
                      </div>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--rz-text-muted)', lineHeight: 1.5 }}>
                      {season.descriptionFa}
                    </p>

                    {season.group !== 'personal' && (
                      <div className="rz-meta-line tabular-nums" style={{ fontSize: '0.73rem' }}>
                        <span>{formatDateRange(season)}</span>
                        <span aria-hidden="true">·</span>
                        <span>اولویت {formatNumber(season.priority, preferences.numerals)}</span>
                      </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 'auto', paddingTop: 4 }}>
                      <button
                        type="button"
                        className={`rz-btn ${isActive ? 'rz-btn-primary' : ''}`}
                        style={{ minHeight: 30, padding: '4px 10px', fontSize: '0.76rem' }}
                        onClick={() => {
                          onUpdateTheme({
                            ...themeSettings,
                            seasonalMode: 'manual',
                            manualSeasonId: season.id,
                          });
                          onNotify(`پیش‌نمایش تم «${season.nameFa}» فعال شد.`);
                        }}
                      >
                        <Eye size={13} />
                        <span>{isActive ? 'فعال' : 'پیش‌نمایش / فعال'}</span>
                      </button>

                      {season.group !== 'personal' && (
                        <button
                          type="button"
                          className="rz-btn"
                          style={{ minHeight: 30, padding: '4px 9px', fontSize: '0.74rem' }}
                          onClick={() => toggleSeasonEnabled(season)}
                        >
                          {isDisabled ? 'روشن کردن' : 'خودکار'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
