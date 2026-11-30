'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Monitor, Moon, Sun, Type } from 'lucide-react';
import {
  FONT_SCALE_PX,
  FONT_SCALE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  isValidFontScaleMode,
  isValidThemeMode,
  type FontScaleMode,
  type ThemeMode,
} from '@/lib/theme';

export type { ThemeMode, FontScaleMode };
export { isValidThemeMode, isValidFontScaleMode };

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  cycleTheme: () => void;
  fontScale: FontScaleMode;
  setFontScale: (next: FontScaleMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyThemeToDocument(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldDark = mode === 'dark' || (mode === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', shouldDark);
}

function applyFontScaleToDocument(scale: FontScaleMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.style.fontSize = FONT_SCALE_PX[scale];
}

export function ThemeProvider({
  initialTheme = 'system',
  initialFontScale = 'md',
  children,
}: {
  initialTheme?: ThemeMode;
  initialFontScale?: FontScaleMode;
  children: ReactNode;
}) {
  const [theme, setThemeState] = useState<ThemeMode>(initialTheme);
  const [fontScale, setFontScaleState] = useState<FontScaleMode>(initialFontScale);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Abaikan jika storage terbatas
    }
    if (typeof document !== 'undefined') {
      document.cookie = `${THEME_STORAGE_KEY}=${next}; Max-Age=31536000; Path=/; SameSite=Lax`;
    }
    applyThemeToDocument(next);
  }, []);

  const setFontScale = useCallback((next: FontScaleMode) => {
    setFontScaleState(next);
    try {
      localStorage.setItem(FONT_SCALE_STORAGE_KEY, next);
    } catch {
      // Abaikan jika storage terbatas
    }
    if (typeof document !== 'undefined') {
      document.cookie = `${FONT_SCALE_STORAGE_KEY}=${next}; Max-Age=31536000; Path=/; SameSite=Lax`;
    }
    applyFontScaleToDocument(next);
  }, []);

  const cycleTheme = useCallback(() => {
    const order: ThemeMode[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    setTheme(next);
  }, [theme, setTheme]);

  useEffect(() => {
    applyFontScaleToDocument(fontScale);
  }, [fontScale]);

  useEffect(() => {
    applyThemeToDocument(theme);
    if (theme !== 'system') return;

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeToDocument('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  return (
    <ThemeContext.Provider
      value={{ theme, setTheme, cycleTheme, fontScale, setFontScale }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}

const THEME_OPTIONS: Array<{
  value: ThemeMode;
  label: string;
  Icon: typeof Monitor;
}> = [
  { value: 'system', label: 'Sistem', Icon: Monitor },
  { value: 'light', label: 'Terang', Icon: Sun },
  { value: 'dark', label: 'Gelap', Icon: Moon },
];

export function ThemeSegmentedControl() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Pilih mode tampilan"
      className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-recessed"
    >
      {THEME_OPTIONS.map(({ value, label, Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(value)}
            className={`whitespace-nowrap shrink-0 h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.97] cursor-pointer ${
              active
                ? 'bg-surface text-ink shadow-[0_1px_3px_rgba(15,23,42,0.12)] dark:bg-[#3A3A3C]'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

const THEME_LABELS: Record<ThemeMode, string> = {
  system: 'Sistem',
  light: 'Terang',
  dark: 'Gelap',
};

export function ThemeQuickToggle({ compact = false }: { compact?: boolean }) {
  const { theme, cycleTheme } = useTheme();

  const Icon =
    theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  if (compact) {
    return (
      <button
        type="button"
        onClick={cycleTheme}
        title={`Tampilan: ${THEME_LABELS[theme]}`}
        aria-label={`Ubah tampilan (saat ini ${THEME_LABELS[theme]})`}
        className="whitespace-nowrap shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-full text-ink-muted hover:text-ink hover:bg-surface transition-colors duration-150 cursor-pointer"
      >
        <Icon className="w-4 h-4" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={cycleTheme}
      role="menuitem"
      className="whitespace-nowrap shrink-0 w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors duration-150 cursor-pointer"
    >
      <span className="flex items-center gap-2.5">
        <Icon className="w-4 h-4 text-clinical" />
        Tampilan
      </span>
      <span className="text-xs font-semibold text-ink-muted">
        {THEME_LABELS[theme]}
      </span>
    </button>
  );
}

const FONT_SCALE_OPTIONS: Array<{ value: FontScaleMode; label: string }> = [
  { value: 'sm', label: 'Kecil' },
  { value: 'md', label: 'Normal' },
  { value: 'lg', label: 'Besar' },
];

export function FontScaleSegmentedControl() {
  const { fontScale, setFontScale } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Pilih ukuran teks"
      className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-recessed"
    >
      {FONT_SCALE_OPTIONS.map(({ value, label }) => {
        const active = fontScale === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setFontScale(value)}
            className={`whitespace-nowrap shrink-0 h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.97] cursor-pointer ${
              active
                ? 'bg-surface text-ink shadow-[0_1px_3px_rgba(15,23,42,0.12)] dark:bg-[#3A3A3C]'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Type className="w-3.5 h-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
