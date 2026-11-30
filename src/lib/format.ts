const ID_LOCALE = 'id-ID';

export function formatTanggal(isoDate: string | null | undefined): string {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(ID_LOCALE, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

export function formatTanggalPanjang(isoDate: string | null | undefined): string {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(ID_LOCALE, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

export function formatTanggalWaktu(isoDate: string | null | undefined): string {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(ID_LOCALE, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

export function hitungUsia(tglLahir: string | null | undefined): string {
  if (!tglLahir) return '-';
  const birth = new Date(tglLahir);
  if (Number.isNaN(birth.getTime())) return '-';
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 ? `${age} tahun` : '-';
}

export function toDateInputValue(isoDate: string | null | undefined): string {
  if (!isoDate) return '';
  return isoDate.slice(0, 10);
}

export function toDateTimeLocalInput(isoDate?: string | null): string {
  const date = isoDate ? new Date(isoDate) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const tzOffsetMs = 7 * 60 * 60 * 1000;
  const wibDate = new Date(date.getTime() + tzOffsetMs);
  return wibDate.toISOString().slice(0, 16);
}

export function formatNoRM(idPsn: number): string {
  return `RM-${String(idPsn).padStart(5, '0')}`;
}
