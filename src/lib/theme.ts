export type ThemeMode = 'system' | 'light' | 'dark';

export const THEME_STORAGE_KEY = 'rsj-theme';

export function isValidThemeMode(
  raw: string | null | undefined
): raw is ThemeMode {
  return raw === 'system' || raw === 'light' || raw === 'dark';
}
