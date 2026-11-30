export type ThemeMode = 'system' | 'light' | 'dark';
export type FontScaleMode = 'sm' | 'md' | 'lg';

export const THEME_STORAGE_KEY = 'rsj-theme';
export const FONT_SCALE_STORAGE_KEY = 'rsj-font-scale';

export const FONT_SCALE_PX: Record<FontScaleMode, string> = {
  sm: '14px',
  md: '16px',
  lg: '18px',
};

export function isValidThemeMode(
  raw: string | null | undefined
): raw is ThemeMode {
  return raw === 'system' || raw === 'light' || raw === 'dark';
}

export function isValidFontScaleMode(
  raw: string | null | undefined
): raw is FontScaleMode {
  return raw === 'sm' || raw === 'md' || raw === 'lg';
}
