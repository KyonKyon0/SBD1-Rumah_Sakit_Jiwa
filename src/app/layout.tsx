import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import { THEME_STORAGE_KEY, isValidThemeMode } from '@/lib/theme';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Klinik RSJ — Pelayanan Medis & Klinis',
  description:
    'Sistem Informasi Pelayanan Medis, Tindakan Terapi, dan Peresepan Klinis untuk Klinik Rawat Jalan.',
};

const THEME_INIT_SCRIPT = `(function(){try{var k='rsj-theme';var m=null;var c=document.cookie.match(/(?:^|;\\s*)rsj-theme=([^;]+)/);if(c)m=c[1];if(!m)m=localStorage.getItem(k);if(m!=='light'&&m!=='dark'&&m!=='system')m='system';var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const rawTheme = cookieStore.get(THEME_STORAGE_KEY)?.value;
  const initialTheme = isValidThemeMode(rawTheme) ? rawTheme : 'system';

  return (
    <html
      lang="id"
      className={plusJakartaSans.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-canvas text-ink font-sans antialiased">
        <ThemeProvider initialTheme={initialTheme}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
