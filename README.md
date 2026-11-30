# Sistem Informasi Pelayanan Medis, Tindakan Terapi, dan Peresepan Klinis (Klinik RSJ)

[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.4-149eca?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_17-3ecf8e?logo=supabase)](https://supabase.com/)

Aplikasi web terpusat untuk operasional **Klinik Rawat Jalan** yang mengintegrasikan pencatatan data master klinisi dan pasien, asesmen/pemeriksaan medis oleh dokter, pencatatan sesi dan lembar kemajuan (*progress note*) terapi, peresepan obat klinis, serta pelaporan dan pencetakan dokumen medis A4.

---

## 1. Ruang Lingkup & Aktor Sistem

### Tujuan & Batasan Sistem
- **Masalah yang Diselesaikan:** Mengatasi pencatatan rekam medis manual yang rentan inkonsistensi, penjadwalan serta evaluasi sesi terapi yang belum terpusat, dan minimnya integrasi antara diagnosa dokter dengan riwayat peresepan obat.
- **Ruang Lingkup:** Registrasi pasien, pengelolaan data master dokter & pasien, asesmen/pemeriksaan medis, pencatatan tindakan & jadwal terapi, penerbitan resep medis, pelaporan klinis, dan pencetakan dokumen.
- **Di Luar Batasan Sistem:** Pengadaan/stok logistik farmasi, akuntansi umum, dan sistem penggajian.

### Aktor & Matriks Hak Akses (RBAC 3 Peran Internal)
Sistem hanya melayani **3 pengguna internal** yang memiliki akun login. **Pasien** dan **Bagian Farmasi** merupakan entitas luar tanpa akun login (menerima dokumen cetak/digital melalui staf).

| Aktor (`role`) | Tugas Utama | Hak Akses Data (`RLS` & Aplikasi) |
| :--- | :--- | :--- |
| **`admin`** *(Staf Administrasi Medis)* | Registrasi pasien, pengelolaan master dokter & akun staf, Database Studio, cetak dokumen & laporan | CRUD penuh pada `dr`, `psn`, `profiles`; baca & operasional penuh pada `pmrks`, `s_trp`, `rsp` |
| **`dokter`** *(Dokter)* | Asesmen pemeriksaan klinis, penulisan diagnosa, penerbitan resep obat, cetak resume & resep | Baca `dr`, `psn`, `s_trp`; CRUD pada `pmrks` dan `rsp` |
| **`terapis`** *(Terapis)* | Pencatatan jadwal, tindakan, dan *progress note* terapi berdasarkan rujukan diagnosa dokter | Baca `psn` dan `pmrks` (rujukan diagnosa *read-only*); CRUD penuh pada `s_trp`; tanpa akses `rsp` dan `dr` |

---

## 2. Rancangan Aplikasi Web

### Arsitektur & Keamanan 3 Lapis
1. **Lapisan 1 — Proxy/Middleware (`src/middleware.ts`):** Menyegarkan sesi JWT via `supabase.auth.getClaims()`, melindungi seluruh rute `/dashboard/*` dan `/print/*`, mengalihkan user yang belum login ke `/login`, serta membatasi `/dashboard/admin/*` hanya untuk `admin`.
2. **Lapisan 2 — Server Component & Action Guards (`src/lib/auth.ts`):** Fungsi `requireUser(allowedRoles?)` dan `requireActionUser(allowedRoles?)` memvalidasi sesi aktif dan peran staf sebelum render halaman maupun eksekusi Server Actions.
3. **Lapisan 3 — PostgreSQL Row-Level Security (`RLS`):** Setiap tabel (`dr`, `psn`, `pmrks`, `s_trp`, `rsp`, `profiles`) dilindungi 4 policy (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) berbasis `private.get_my_role()`.

### Peta Rute Aplikasi (17 Rute App Router)

| Rute | Akses Peran | Fungsi Utama |
| :--- | :--- | :--- |
| `/login` | Publik (Guest) | Autentikasi staf internal (`admin`, `dokter`, `terapis`) |
| `/dashboard` | Semua Staf | Ringkasan metrik klinis & pintasan aksi cepat sesuai peran |
| `/dashboard/pasien` | Semua Staf | Daftar pasien, pencarian, & registrasi pasien baru (`admin`) |
| `/dashboard/pasien/[id]` | Semua Staf | Rekam medis terpadu pasien: profil, riwayat pemeriksaan, terapi, & resep |
| `/dashboard/dokter` | `admin` | Manajemen data master dokter & nomor STR |
| `/dashboard/pemeriksaan` | Semua Staf | Riwayat asesmen/pemeriksaan klinis dokter |
| `/dashboard/pemeriksaan/baru` | `admin`, `dokter` | Form terpadu pemeriksaan + multi-item resep dalam satu transaksi ACID |
| `/dashboard/terapi` | Semua Staf | Jadwal, tindakan, *progress note* (`cat_prog`), & panel rujukan diagnosa dokter (*read-only*) |
| `/dashboard/laporan` | `admin`, `dokter` | Rekapitulasi layanan dokter per periode, utilisasi terapi, log resep, & ekspor CSV (UTF-8 BOM) |
| `/dashboard/admin` | `admin` | Manajemen akun staf internal & penautan profil ke data master dokter |
| `/dashboard/admin/database` | `admin` | Database Studio: diagram ERD interaktif SVG & *Table Explorer* CRUD per tabel |
| `/dashboard/pengaturan` | Semua Staf | Pembaruan nama lengkap, foto profil (kompresi WebP `<canvas>` 320×320), & preferensi tema |
| `/print/resume/[id_psn]` | `admin`, `dokter` | Cetak A4 Lembar Resume Rekam Medis Pasien |
| `/print/resep/[id_pmrks]` | `admin`, `dokter` | Cetak A4 Salinan Resep Obat Digital |
| `/print/terapi/[id_psn]` | `admin`, `terapis` | Cetak A4 Lembar Kemajuan (*Progress Note*) & Jadwal Terapi |

### Fitur Teknis & Standar Desain UI/UX
- **Sistem Desain:** Mengikuti **Apple iOS System Grouped UI + Clinical Bento** (`DESIGN.md`) dengan *Zero Gradients*, *Zero Neon Glow*, *Zero Breathing Animations*, serta *Zero-FOUC* tema **Terang / Gelap / Sistem** (`ThemeProvider`).
- **Responsivitas Dual-View (`ResponsiveDataView`):** Tampilan *iOS compact cards* + *floating glass bottom dock* pada layar `< 768px`, dan tabel terstruktur + sidebar `w-64` pada layar `>= 768px`.
- **Transaksi ACID Pemeriksaan & Resep:** RPC PostgreSQL `create_pemeriksaan_with_resep` menjamin data `pmrks` dan daftar obat `rsp` tersimpan atomik (batal seluruhnya jika ada validasi item yang gagal).
- **Ekspor CSV Ramah Excel:** Menggunakan RFC 4180 *quoting* + UTF-8 BOM (`\uFEFF`) dan CRLF (`\r\n`).

---

## 3. Rancangan Basis Data (PostgreSQL 17 + Supabase)

Basis data terdiri dari **5 tabel klinis inti** (`dr`, `psn`, `pmrks`, `s_trp`, `rsp`) dan **1 tabel akun staf internal** (`profiles`) dengan total **35 kolom**, **14 indeks**, serta **1 bucket Storage (`avatars`)**.

### Diagram Relasi Entitas (ERD)

```mermaid
erDiagram
    dr ||--o{ pmrks : "melakukan (id_dr)"
    psn ||--o{ pmrks : "menjalani (id_psn)"
    psn ||--o{ s_trp : "mengikuti (id_psn)"
    pmrks ||--o{ rsp : "menghasilkan (id_pmrks)"
    dr ||--o| profiles : "ditautkan ke akun (id_dr)"

    dr {
        int id_dr PK
        varchar nama
        varchar sps
        varchar no_str UK
        varchar no_telp
    }
    psn {
        int id_psn PK
        varchar nma
        date tgl_lhr
        varchar jns_klmn
        text almt
        varchar ktk_wli
        date tgl_msk
    }
    pmrks {
        int id_pmrks PK
        int id_psn FK
        int id_dr FK
        timestamptz tgl
        text dgns
        text cttn
    }
    s_trp {
        int id_trp PK
        int id_psn FK
        timestamptz tgl
        varchar jns_trp
        varchar nm_trps
        text cat_prog
    }
    rsp {
        int id_rsp PK
        int id_pmrks FK
        varchar nm_obt
        varchar dss
        varchar ket
    }
    profiles {
        uuid id PK_FK
        varchar full_name
        varchar role
        int id_dr FK
        text avatar_url
        timestamptz created_at
    }
```

### Struktur Data Fisik (Data Dictionary)

1. **`public.dr` (Master Dokter)**
   - `id_dr` `INTEGER` `PK` (`GENERATED BY DEFAULT AS IDENTITY`)
   - `nama` `VARCHAR(100)` `NOT NULL`
   - `sps` `VARCHAR(50)` `NULL`
   - `no_str` `VARCHAR(50)` `NOT NULL UNIQUE`
   - `no_telp` `VARCHAR(20)` `NULL`

2. **`public.psn` (Master Pasien)**
   - `id_psn` `INTEGER` `PK` (`GENERATED BY DEFAULT AS IDENTITY`)
   - `nma` `VARCHAR(100)` `NOT NULL`
   - `tgl_lhr` `DATE` `NULL`
   - `jns_klmn` `VARCHAR(10)` `NULL CHECK (jns_klmn IN ('Laki-laki', 'Perempuan'))`
   - `almt` `TEXT` `NULL`
   - `ktk_wli` `VARCHAR(20)` `NULL`
   - `tgl_msk` `DATE` `NOT NULL DEFAULT CURRENT_DATE`

3. **`public.pmrks` (Pemeriksaan Klinis)**
   - `id_pmrks` `INTEGER` `PK` (`GENERATED BY DEFAULT AS IDENTITY`)
   - `id_psn` `INTEGER` `NOT NULL FK → psn(id_psn) ON UPDATE CASCADE ON DELETE RESTRICT`
   - `id_dr` `INTEGER` `NOT NULL FK → dr(id_dr) ON UPDATE CASCADE ON DELETE RESTRICT`
   - `tgl` `TIMESTAMPTZ` `NOT NULL DEFAULT now()`
   - `dgns` `TEXT` `NOT NULL`
   - `cttn` `TEXT` `NULL`

4. **`public.s_trp` (Sesi & Progress Note Terapi)**
   - `id_trp` `INTEGER` `PK` (`GENERATED BY DEFAULT AS IDENTITY`)
   - `id_psn` `INTEGER` `NOT NULL FK → psn(id_psn) ON UPDATE CASCADE ON DELETE RESTRICT`
   - `tgl` `TIMESTAMPTZ` `NOT NULL DEFAULT now()`
   - `jns_trp` `VARCHAR(50)` `NULL`
   - `nm_trps` `VARCHAR(100)` `NULL`
   - `cat_prog` `TEXT` `NULL`

5. **`public.rsp` (Resep Farmasi)**
   - `id_rsp` `INTEGER` `PK` (`GENERATED BY DEFAULT AS IDENTITY`)
   - `id_pmrks` `INTEGER` `NOT NULL FK → pmrks(id_pmrks) ON UPDATE CASCADE ON DELETE RESTRICT`
   - `nm_obt` `VARCHAR(100)` `NOT NULL`
   - `dss` `VARCHAR(50)` `NULL`
   - `ket` `VARCHAR(100)` `NULL`

6. **`public.profiles` (Akun Staf Internal)**
   - `id` `UUID` `PK FK → auth.users(id) ON DELETE CASCADE`
   - `full_name` `VARCHAR(100)` `NOT NULL`
   - `role` `VARCHAR(20)` `NOT NULL DEFAULT 'terapis' CHECK (role IN ('admin', 'dokter', 'terapis'))`
   - `id_dr` `INTEGER` `NULL FK → dr(id_dr) ON UPDATE CASCADE ON DELETE SET NULL`
   - `avatar_url` `TEXT` `NULL`
   - `created_at` `TIMESTAMPTZ` `NOT NULL DEFAULT now()`

### Trigger, Fungsi SQL & Storage
- **`handle_new_user()` (`AFTER INSERT ON auth.users`):** Menetapkan default `role = 'terapis'` dan hanya mengizinkan `admin`, `dokter`, atau `terapis`.
- **`protect_profile_privileged_fields()` (`BEFORE UPDATE ON public.profiles`):** Mengunci perubahan kolom `role` dan `id_dr` hanya untuk `admin` atau `service_role`.
- **`create_pemeriksaan_with_resep(...)`:** Fungsi RPC `SECURITY DEFINER` untuk menyimpan pemeriksaan dan multi-item resep secara atomik.
- **Storage Bucket `avatars`:** Bucket publik (batas `2 MB`, format `image/webp`, `image/jpeg`, `image/png`) dengan RLS pemilik folder `${auth.uid()}/...`.

---

## 4. Tech Stack

- **Framework & Runtime:** Next.js `^16.4.6` (App Router + Turbopack), React `^19.2.4`, TypeScript `^5.9.3` (Strict Mode)
- **Styling & Ikon:** Tailwind CSS `^4.3.5`, `Plus Jakarta Sans` (`next/font/google`), Lucide React `^1.80.0`
- **Backend & Database:** Supabase (`@supabase/supabase-js ^2.119.2`, `@supabase/ssr ^0.12.7`), PostgreSQL 17, Supabase Auth & Storage
- **Validasi & Kualitas Kode:** Zod `^4.6.7`, ESLint `^9.39.0` (`eslint-config-next ^16.4.6`)
- **Zero-Bloat:** Tanpa library animasi/UI/state eksternal (tanpa Framer Motion, GSAP, Redux/Zustand, Axios, ataupun library grafik eksternal).

---

## 5. Panduan Instalasi & Penggunaan

### Prasyarat
- **Node.js** v22+ (produksi berjalan di Node.js v26) & **npm**
- Proyek **Supabase** (PostgreSQL + Auth + Storage)

### 1. Konfigurasi Environment
Salin `.env.example` menjadi `.env.local` lalu isi kredensial Supabase Anda:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
DATABASE_URL=postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres
```

### 2. Migrasi Basis Data
Jalankan seluruh berkas SQL di folder `supabase/migrations/` secara berurutan pada **Supabase Dashboard → SQL Editor** (termasuk migrasi penyelarasan terakhir `20261129202500_align_internal_3_roles_schema.sql`).

### 3. Menjalankan Secara Lokal

```bash
# Instal dependensi
npm install

# Jalankan mode pengembangan (Turbopack)
npm run dev

# Cek tipe TypeScript & linting
npx tsc --noEmit
npm run lint

# Build & jalankan versi produksi
npm run build
npm run start
```

Aplikasi lokal dapat diakses di `http://localhost:3000` (produksi berjalan di `https://rs-jiwa.oscartambunan.my.id`).

---

## 6. Dokumentasi Tambahan
- [detail.md](file:///d:/Codinge_Here/RSJ/detail.md) — Dokumentasi arsitektur, algoritma, data dictionary lengkap, struktur folder, dan statistik baris kode.
- [DESIGN.md](file:///d:/Codinge_Here/RSJ/DESIGN.md) — Panduan token desain, palet Light/Dark, tipografi, dan standar komponen antarmuka.
- [AAPANEL.md](file:///d:/Codinge_Here/RSJ/AAPANEL.md) — Catatan topologi dan deployment VPS aaPanel + Cloudflare Tunnel.
