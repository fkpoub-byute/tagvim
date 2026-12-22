import type { CalendarEvent, CanonicalDate, HijriConvention } from '../../types/calendar';
import type {
  FontFamilyPreset,
  MotionPreset,
  RadiusPreset,
  ResolvedTheme,
  ShadowPreset,
  ThemeSettings,
  WidgetSettings,
} from '../../types/theme';
import { resolveActiveSeason } from '../seasonal-engine/scheduler';
import { COLOR_PALETTES, VISUAL_STYLE_MAP } from './visualStyles';

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  if (clean.length !== 6) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return null;
  return [r, g, b];
}

function rgba(hex: string, alpha: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function getRadiusValue(preset: RadiusPreset): { card: string; panel: string; control: string; cell: string } {
  switch (preset) {
    case 'sharp':
      return { card: '2px', panel: '2px', control: '2px', cell: '2px' };
    case 'sm':
      return { card: '8px', panel: '10px', control: '6px', cell: '6px' };
    case 'md':
      return { card: '12px', panel: '14px', control: '8px', cell: '8px' };
    case 'lg':
      return { card: '18px', panel: '22px', control: '12px', cell: '12px' };
    case 'pill':
      return { card: '26px', panel: '28px', control: '999px', cell: '999px' };
  }
}

function getShadowValue(preset: ShadowPreset, isDark: boolean): { card: string; elevated: string } {
  if (preset === 'none') return { card: 'none', elevated: 'none' };
  if (preset === 'subtle') {
    return isDark
      ? {
          card: '0 2px 10px rgba(0, 0, 0, 0.28)',
          elevated: '0 8px 24px rgba(0, 0, 0, 0.42)',
        }
      : {
          card: '0 2px 8px rgba(15, 23, 42, 0.06)',
          elevated: '0 8px 22px rgba(15, 23, 42, 0.1)',
        };
  }
  if (preset === 'medium') {
    return isDark
      ? {
          card: '0 8px 24px rgba(0, 0, 0, 0.38)',
          elevated: '0 16px 40px rgba(0, 0, 0, 0.52)',
        }
      : {
          card: '0 8px 24px rgba(15, 23, 42, 0.09), 0 2px 6px rgba(15, 23, 42, 0.05)',
          elevated: '0 18px 42px rgba(15, 23, 42, 0.14)',
        };
  }
  return isDark
    ? {
        card: '0 14px 38px rgba(0, 0, 0, 0.55)',
        elevated: '0 24px 64px rgba(0, 0, 0, 0.68)',
      }
    : {
        card: '0 14px 34px rgba(15, 23, 42, 0.14), 0 4px 10px rgba(15, 23, 42, 0.06)',
        elevated: '0 26px 60px rgba(15, 23, 42, 0.2)',
      };
}

function getFontFamilyCss(preset: FontFamilyPreset | undefined): string {
  switch (preset) {
    case 'system-persian':
      return '"Segoe UI", Tahoma, "Vazirmatn", sans-serif';
    case 'classic-naskh':
      return '"Vazirmatn", "Traditional Arabic", "B Nazanin", Georgia, serif';
    case 'mono-clean':
      return '"Vazirmatn", "Cascadia Mono", ui-monospace, monospace';
    case 'vazirmatn':
    default:
      return '"Vazirmatn", "Segoe UI", Tahoma, sans-serif';
  }
}

function getMotionDuration(preset: MotionPreset | undefined): number {
  if (preset === 'reduced') return 0;
  if (preset === 'smooth') return 260;
  return 160;
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/**
 * Predictable, priority-ordered theme composition engine:
 * Default -> Base Visual Style -> Palette -> Active Seasonal / Event Theme -> Explicit User Overrides -> Accessibility Constraints
 */
export function composeTheme(
  settings: ThemeSettings,
  todayCanonical: CanonicalDate,
  events: CalendarEvent[],
  hijriConvention: HijriConvention = 'astronomical',
  hijriOffset: number = 0
): ResolvedTheme {
  const effectiveStyleId = settings.accessibilityHighContrast ? 'high-contrast' : settings.baseStyle;
  const styleMeta = VISUAL_STYLE_MAP[effectiveStyleId] ?? VISUAL_STYLE_MAP['fluent'];
  const palette = COLOR_PALETTES.find((p) => p.id === settings.paletteId) ?? COLOR_PALETTES[0];

  const seasonRes = settings.accessibilityHighContrast
    ? { season: null, source: 'none' as const }
    : resolveActiveSeason(todayCanonical, settings, events, hijriConvention, hijriOffset);

  const activeSeason = seasonRes.season;
  const effectiveMode: 'light' | 'dark' =
    settings.colorMode === 'system'
      ? getSystemPrefersDark()
        ? 'dark'
        : 'light'
      : settings.colorMode;

  const isDark = effectiveMode === 'dark';
  const ov = settings.overrides;

  // Base style values
  let canvasHex = isDark ? styleMeta.tokens.canvasBgDark : styleMeta.tokens.canvasBgLight;
  let surfaceHex = isDark ? styleMeta.tokens.surfaceBgDark : styleMeta.tokens.surfaceBgLight;
  let cardHex = isDark ? styleMeta.tokens.cardBgDark : styleMeta.tokens.cardBgLight;
  let accentHex = isDark ? palette.accentDark : palette.accent;
  let holidayHex = isDark ? styleMeta.tokens.holidayDark : palette.holiday;
  let borderColor = isDark ? styleMeta.tokens.borderColorDark : styleMeta.tokens.borderColorLight;
  let ambient = isDark
    ? styleMeta.tokens.ambientGradientDark ?? 'none'
    : styleMeta.tokens.ambientGradientLight ?? 'none';

  // Apply palette when non-high-contrast
  if (effectiveStyleId === 'high-contrast') {
    accentHex = isDark ? styleMeta.tokens.accentDark : styleMeta.tokens.accentLight;
    holidayHex = isDark ? styleMeta.tokens.holidayDark : styleMeta.tokens.holidayLight;
  }

  // Layer: Active Seasonal / Event Theme (preserves base visual style geometry/glass/shadows!)
  if (activeSeason) {
    accentHex = isDark ? activeSeason.palette.accentDark : activeSeason.palette.accent;
    holidayHex = activeSeason.palette.holiday;
    if (!styleMeta.supportsGlass) {
      canvasHex = isDark ? activeSeason.palette.canvasTintDark : activeSeason.palette.canvasTintLight;
      surfaceHex = isDark ? activeSeason.palette.surfaceTintDark : activeSeason.palette.surfaceTintLight;
    } else {
      surfaceHex = isDark ? activeSeason.palette.surfaceTintDark : activeSeason.palette.surfaceTintLight;
      borderColor = isDark ? activeSeason.palette.borderTintDark : activeSeason.palette.borderTintLight;
    }
    ambient = isDark ? activeSeason.palette.ambientDark : activeSeason.palette.ambientLight;
  }

  // Layer: Explicit User Overrides
  if (ov.accent && (!activeSeason || settings.userOverridesBeatSeasonal)) {
    accentHex = ov.accent;
  }
  if (ov.background && (!activeSeason || settings.userOverridesBeatSeasonal)) {
    canvasHex = ov.background;
  }
  if (ov.surface && (!activeSeason || settings.userOverridesBeatSeasonal)) {
    surfaceHex = ov.surface;
    cardHex = ov.surface;
  }
  if (ov.holidayColor) {
    holidayHex = ov.holidayColor;
  }

  const radiusPreset = ov.radiusPreset ?? styleMeta.tokens.radiusPreset;
  const shadowPreset = ov.shadowPreset ?? styleMeta.tokens.shadowPreset;
  const radii = getRadiusValue(radiusPreset);
  const shadows = getShadowValue(shadowPreset, isDark);

  const surfaceOpacity = settings.accessibilityHighContrast
    ? 1
    : ov.surfaceOpacity !== undefined
    ? ov.surfaceOpacity
    : styleMeta.tokens.surfaceOpacity;

  const blurPx = settings.accessibilityHighContrast
    ? 0
    : ov.blurPx !== undefined
    ? ov.blurPx
    : styleMeta.tokens.blurPx;

  const borderIntensity = ov.borderIntensity ?? styleMeta.tokens.borderOpacity;
  const highlightIntensity = ov.highlightIntensity ?? styleMeta.tokens.highlightOpacity;

  const textPrimary = isDark ? styleMeta.tokens.textPrimaryDark : styleMeta.tokens.textPrimaryLight;
  const textSecondary = settings.accessibilityHighContrast || ov.contrastBoost
    ? isDark
      ? '#f3f4f6'
      : '#111827'
    : isDark
    ? styleMeta.tokens.textSecondaryDark
    : styleMeta.tokens.textSecondaryLight;

  const fontFamilyCss = getFontFamilyCss(ov.fontFamily);
  const fontScale = Math.max(0.85, Math.min(1.25, ov.fontSizeScale ?? 1));
  const motionPreset: MotionPreset = settings.accessibilityHighContrast
    ? 'reduced'
    : ov.motionPreset ?? 'standard';
  const motionDurationMs = getMotionDuration(motionPreset);

  // Pick crisp foreground on accent
  const accentRgb = hexToRgb(accentHex);
  const accentLuminance = accentRgb
    ? (0.299 * accentRgb[0] + 0.587 * accentRgb[1] + 0.114 * accentRgb[2]) / 255
    : 0.4;
  const accentFg = accentLuminance > 0.6 ? '#0f172a' : '#ffffff';

  const cssVars: Record<string, string> = {
    '--rz-canvas': canvasHex,
    '--rz-ambient': ambient,
    '--rz-surface': rgba(surfaceHex, surfaceOpacity),
    '--rz-surface-solid': surfaceHex,
    '--rz-card': rgba(cardHex, Math.min(1, surfaceOpacity + (styleMeta.supportsGlass ? 0.08 : 0))),
    '--rz-card-hover': isDark ? rgba('#ffffff', 0.06) : rgba('#0f172a', 0.04),
    '--rz-text': textPrimary,
    '--rz-text-muted': textSecondary,
    '--rz-accent': accentHex,
    '--rz-accent-fg': accentFg,
    '--rz-accent-soft': rgba(accentHex, isDark ? 0.2 : 0.12),
    '--rz-holiday': holidayHex,
    '--rz-holiday-soft': rgba(holidayHex, isDark ? 0.2 : 0.1),
    '--rz-event-default': ov.eventColor ?? palette.eventDefault,
    '--rz-border': borderColor,
    '--rz-border-strong': isDark
      ? rgba('#ffffff', Math.max(0.14, borderIntensity * 0.34))
      : rgba('#0f172a', Math.max(0.09, borderIntensity * 0.22)),
    '--rz-glass-highlight': `inset 0 1px 0 ${rgba('#ffffff', isDark ? highlightIntensity * 0.22 : highlightIntensity * 0.72)}`,
    '--rz-blur': `${blurPx}px`,
    '--rz-radius-card': radii.card,
    '--rz-radius-panel': radii.panel,
    '--rz-radius-control': radii.control,
    '--rz-radius-cell': radii.cell,
    '--rz-shadow-card': shadows.card,
    '--rz-shadow-elevated': shadows.elevated,
    '--rz-font': fontFamilyCss,
    '--rz-font-scale': String(fontScale),
    '--rz-motion-ms': `${motionDurationMs}ms`,
  };

  return {
    styleId: effectiveStyleId,
    effectiveMode,
    activeSeason,
    seasonSource: seasonRes.source,
    activeSeasonReason: seasonRes.reason,
    decoration:
      activeSeason && settings.enableSeasonalDecorations ? activeSeason.decoration : 'none',
    animateDecoration:
      Boolean(activeSeason) &&
      settings.enableSeasonalDecorations &&
      settings.enableAnimatedDecorations &&
      motionPreset !== 'reduced',
    cssVars,
    fontFamilyCss,
    motionDurationMs,
  };
}

/**
 * Resolves the widget's independent or inherited theme without ever requiring a widget restart.
 */
export function composeWidgetTheme(
  widgetSettings: WidgetSettings,
  appSettings: ThemeSettings,
  appResolved: ResolvedTheme,
  todayCanonical: CanonicalDate,
  events: CalendarEvent[],
  hijriConvention: HijriConvention = 'astronomical',
  hijriOffset: number = 0
): ResolvedTheme {
  if (widgetSettings.themeFollowMode === 'follow-app') {
    const merged: ThemeSettings = {
      ...appSettings,
      enableSeasonalDecorations: widgetSettings.enableDecorations && appSettings.enableSeasonalDecorations,
      overrides: {
        ...appSettings.overrides,
        fontSizeScale: widgetSettings.independentFontScale,
      },
    };
    return composeTheme(merged, todayCanonical, events, hijriConvention, hijriOffset);
  }

  if (widgetSettings.themeFollowMode === 'no-seasonal') {
    const merged: ThemeSettings = {
      ...appSettings,
      seasonalMode: 'disabled',
      enableSeasonalDecorations: false,
      overrides: {
        ...appSettings.overrides,
        surfaceOpacity: widgetSettings.independentOpacity,
        blurPx: widgetSettings.independentBlurPx,
        radiusPreset: widgetSettings.independentRadius,
        shadowPreset: widgetSettings.independentShadow,
        fontSizeScale: widgetSettings.independentFontScale,
      },
    };
    return composeTheme(merged, todayCanonical, events, hijriConvention, hijriOffset);
  }

  if (widgetSettings.themeFollowMode === 'follow-seasonal') {
    // Keep widget's independent base style & opacity while inheriting active seasonal accents!
    const merged: ThemeSettings = {
      ...appSettings,
      baseStyle: widgetSettings.independentStyle,
      colorMode: widgetSettings.independentMode,
      paletteId: widgetSettings.independentPaletteId,
      enableSeasonalDecorations: widgetSettings.enableDecorations,
      overrides: {
        surfaceOpacity: widgetSettings.independentOpacity,
        blurPx: widgetSettings.independentBlurPx,
        radiusPreset: widgetSettings.independentRadius,
        shadowPreset: widgetSettings.independentShadow,
        fontSizeScale: widgetSettings.independentFontScale,
        motionPreset: appSettings.overrides.motionPreset,
      },
    };
    return composeTheme(merged, todayCanonical, events, hijriConvention, hijriOffset);
  }

  // Fully independent widget theme
  const merged: ThemeSettings = {
    baseStyle: widgetSettings.independentStyle,
    colorMode: widgetSettings.independentMode,
    paletteId: widgetSettings.independentPaletteId,
    seasonalMode: 'disabled',
    manualSeasonId: null,
    disabledSeasonIds: [],
    enableSeasonalDecorations: false,
    enableAnimatedDecorations: false,
    enableEventThemes: false,
    userOverridesBeatSeasonal: true,
    accessibilityHighContrast: appSettings.accessibilityHighContrast,
    overrides: {
      surfaceOpacity: widgetSettings.independentOpacity,
      blurPx: widgetSettings.independentBlurPx,
      radiusPreset: widgetSettings.independentRadius,
      shadowPreset: widgetSettings.independentShadow,
      fontSizeScale: widgetSettings.independentFontScale,
      motionPreset: appSettings.overrides.motionPreset,
      fontFamily: appSettings.overrides.fontFamily,
    },
  };
  void appResolved;
  return composeTheme(merged, todayCanonical, events, hijriConvention, hijriOffset);
}

export function applyResolvedThemeToRoot(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-style', resolved.styleId);
  root.setAttribute('data-mode', resolved.effectiveMode);
  root.setAttribute('data-season', resolved.activeSeason?.id ?? 'none');
  if (resolved.effectiveMode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  for (const [k, v] of Object.entries(resolved.cssVars)) {
    root.style.setProperty(k, v);
  }
}
