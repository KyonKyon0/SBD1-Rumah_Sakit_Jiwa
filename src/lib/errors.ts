interface PgLikeError {
  code?: string;
  message?: string;
  details?: string;
  status?: number;
}

/**
 * Memetakan error PostgreSQL/Supabase Auth menjadi pesan Bahasa Indonesia yang jelas.
 */
export function mapDatabaseError(error: unknown, fallbackMessage?: string): string {
  if (!error || typeof error !== 'object') {
    return fallbackMessage ?? 'Terjadi kesalahan pada sistem. Silakan coba lagi.';
  }

  const err = error as PgLikeError;
  const code = (err.code ?? '').toLowerCase();
  const msg = (err.message ?? '').toLowerCase();

  if (code === '23505') {
    if (msg.includes('no_str') || msg.includes('dr_no_str')) {
      return 'Nomor STR dokter sudah terdaftar. Gunakan nomor STR lain yang belum digunakan.';
    }
    if (msg.includes('email')) {
      return 'Email sudah terdaftar. Silakan masuk atau gunakan email lain.';
    }
    return 'Data duplikat sudah tercatat di sistem.';
  }

  if (code === '23503') {
    return 'Data tidak dapat dihapus karena masih memiliki riwayat pemeriksaan, resep, atau sesi terapi terkait.';
  }

  if (code === '42501') {
    return 'Akses ditolak. Anda tidak memiliki kewenangan untuk melakukan tindakan ini.';
  }

  if (code === '22023' || code === '23514' || code === '23502') {
    return 'Periksa kembali data yang dimasukkan. Pastikan seluruh kolom wajib terisi dengan benar.';
  }

  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    msg.includes('user already registered') ||
    msg.includes('already been registered')
  ) {
    return 'Email sudah terdaftar. Silakan masuk atau gunakan email lain.';
  }

  if (code === 'email_address_invalid' || (msg.includes('email address') && msg.includes('is invalid'))) {
    return 'Alamat email tidak dapat digunakan. Pastikan format email benar dan aktif, atau hubungi petugas klinik.';
  }

  if (
    code === 'weak_password' ||
    msg.includes('password should be at least')
  ) {
    return 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.';
  }

  if (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    msg.includes('rate limit')
  ) {
    return 'Terlalu banyak percobaan dalam waktu singkat. Silakan tunggu beberapa menit lalu coba lagi.';
  }

  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return 'Email belum diverifikasi. Silakan buka tautan konfirmasi pada kotak masuk email Anda.';
  }

  if (code === 'signup_disabled' || msg.includes('signups not allowed')) {
    return 'Pendaftaran mandiri sedang tidak tersedia saat ini. Silakan hubungi petugas klinik.';
  }

  if (msg.includes('invalid login credentials')) {
    return 'Email atau kata sandi yang Anda masukkan salah.';
  }

  return fallbackMessage ?? 'Terjadi kendala saat memproses permintaan. Silakan coba lagi.';
}
