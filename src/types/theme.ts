import type { CalendarSystem } from './calendar';

export type VisualStyleId =
  | 'soft-ui'
  | 'glassmorphism'
  | 'frosted-glass'
  | 'minimal-swiss'
  | 'fluent'
  | 'material'
  | 'flat'
  | 'aurora'
  | 'transparent'
  | 'high-contrast';

export type ColorMode = 'light' | 'dark' | 'system';

export type RadiusPreset = 'sharp' | 'sm' | 'md' | 'lg' | 'pill';

export type ShadowPreset = 'none' | 'subtle' | 'medium' | 'deep';

export type MotionPreset = 'reduced' | 'standard' | 'smooth';

export type FontFamilyPreset = 'vazirmatn' | 'system-persian' | 'classic-naskh' | 'mono-clean';

export type DecorationType =
  | 'none'
  | 'spring-blossom'
  | 'pomegranate'
  | 'firelight'
  | 'autumn-leaves'
  | 'water-ripple'
  | 'snowflakes'
  | 'falling-snow'
  | 'spooky-glow'
  | 'rose-petals'
  | 'pastel-spring'
  | 'midnight-stars'
  | 'minimal-confetti';

export interface VisualStyleMeta {
  id: VisualStyleId;
  nameFa: string;
  nameEn: string;
  descriptionFa: string;
  badgeFa: string;
  defaultMode: 'light' | 'dark';
  supportsGlass: boolean;
  tokens: {
    surfaceOpacity: number;
    blurPx: number;
    borderOpacity: number;
    highlightOpacity: number;
    radiusPreset: RadiusPreset;
    shadowPreset: ShadowPreset;
    surfaceBgLight: string;
    surfaceBgDark: string;
    canvasBgLight: string;
    canvasBgDark: string;
    cardBgLight: string;
    cardBgDark: string;
    textPrimaryLight: string;
    textPrimaryDark: string;
    textSecondaryLight: string;
    textSecondaryDark: string;
    borderColorLight: string;
    borderColorDark: string;
    accentLight: string;
    accentDark: string;
    holidayLight: string;
    holidayDark: string;
    ambientGradientLight?: string;
    ambientGradientDark?: string;
  };
}

export interface ColorPalette {
  id: string;
  nameFa: string;
  accent: string;
  accentDark: string;
  accentSoft: string;
  holiday: string;
  eventDefault: string;
  canvasTintLight?: string;
  canvasTintDark?: string;
  previewSwatches: [string, string, string];
}

export interface SeasonalDateRange {
  calendar: CalendarSystem;
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
}

export interface SeasonalThemeDefinition {
  id: string;
  nameFa: string;
  nameEn: string;
  group: 'iranian' | 'international' | 'personal';
  descriptionFa: string;
  dateRange: SeasonalDateRange;
  previewDaysBefore: number;
  priority: number; // higher wins when overlapping
  enabledByDefault: boolean;
  preferredMode?: 'light' | 'dark';
  palette: {
    accent: string;
    accentDark: string;
    holiday: string;
    surfaceTintLight: string;
    surfaceTintDark: string;
    canvasTintLight: string;
    canvasTintDark: string;
    ambientLight: string;
    ambientDark: string;
    borderTintLight: string;
    borderTintDark: string;
  };
  decoration: DecorationType;
  decorationLabelFa: string;
  greetingFa: string;
}

export interface ThemeLayerOverrides {
  accent?: string;
  background?: string;
  surface?: string;
  holidayColor?: string;
  eventColor?: string;
  radiusPreset?: RadiusPreset;
  shadowPreset?: ShadowPreset;
  surfaceOpacity?: number; // 0.12 - 1
  blurPx?: number; // 0 - 36
  borderIntensity?: number; // 0 - 1
  highlightIntensity?: number; // 0 - 1
  contrastBoost?: boolean;
  fontFamily?: FontFamilyPreset;
  fontSizeScale?: number; // 0.85 - 1.25
  motionPreset?: MotionPreset;
}

export type SeasonalMode = 'auto' | 'manual' | 'disabled';

export interface ThemeSettings {
  baseStyle: VisualStyleId;
  colorMode: ColorMode;
  paletteId: string;
  seasonalMode: SeasonalMode;
  manualSeasonId: string | null;
  disabledSeasonIds: string[];
  enableSeasonalDecorations: boolean;
  enableAnimatedDecorations: boolean;
  enableEventThemes: boolean;
  /** Layer priority order: true means explicit user overrides beat seasonal palette */
  userOverridesBeatSeasonal: boolean;
  accessibilityHighContrast: boolean;
  overrides: ThemeLayerOverrides;
}

export interface ThemePreset {
  id: string;
  name: string;
  isBuiltIn?: boolean;
  description?: string;
  settings: Pick<ThemeSettings, 'baseStyle' | 'colorMode' | 'paletteId' | 'overrides'>;
}

export type WidgetDisplayMode = 'compact' | 'mini-calendar' | 'expanded' | 'agenda';

export type WidgetThemeFollowMode =
  | 'follow-app'
  | 'follow-seasonal'
  | 'independent'
  | 'no-seasonal';

export interface WidgetSettings {
  visible: boolean;
  displayMode: WidgetDisplayMode;
  themeFollowMode: WidgetThemeFollowMode;
  independentStyle: VisualStyleId;
  independentMode: ColorMode;
  independentPaletteId: string;
  independentOpacity: number; // 0.15 - 1
  independentBlurPx: number; // 0 - 32
  independentRadius: RadiusPreset;
  independentShadow: ShadowPreset;
  independentFontScale: number; // 0.85 - 1.2
  enableDecorations: boolean;
  alwaysOnTop: boolean;
  position: { x: number; y: number };
  size: { width: number; height: number };
  wallpaperPreview: 'dusk' | 'frost' | 'emerald' | 'midnight' | 'paper' | 'sunset';
}

export interface ResolvedTheme {
  styleId: VisualStyleId;
  effectiveMode: 'light' | 'dark';
  activeSeason: SeasonalThemeDefinition | null;
  seasonSource: 'event' | 'seasonal-auto' | 'seasonal-manual' | 'none';
  activeSeasonReason?: string;
  decoration: DecorationType;
  animateDecoration: boolean;
  cssVars: Record<string, string>;
  fontFamilyCss: string;
  motionDurationMs: number;
}
