import {
  formatNoRM,
  formatTanggal,
  formatTanggalWaktu,
  toDateInputValue,
  toDateTimeLocalInput,
} from '@/lib/format';
import type { DbTableName } from '@/lib/validators/database';
import type {
  Dokter,
  Pasien,
  Pemeriksaan,
  Profile,
  Resep,
  Terapi,
} from '@/types/clinical';

export interface DatabaseDataset {
  dr: Dokter[];
  psn: Pasien[];
  pmrks: Pemeriksaan[];
  s_trp: Terapi[];
  rsp: Resep[];
  profiles: Profile[];
}

export type FormValues = Record<string, string>;

export const TABLE_LABELS: Record<DbTableName, string> = {
  psn: 'psn · Pasien',
  dr: 'dr · Dokter',
  pmrks: 'pmrks · Periksa',
  s_trp: 's_trp · Terapi',
  rsp: 'rsp · Resep',
  profiles: 'profiles · Akun',
};

export interface TableResolvers {
  patientLabel: (idPsn: number) => string;
  doctorLabel: (idDr: number) => string;
  examLabel: (idPmrks: number) => string;
}

export function createTableResolvers(dataset: DatabaseDataset): TableResolvers {
  const patientMap = new Map(dataset.psn.map((p) => [p.id_psn, p]));
  const doctorMap = new Map(dataset.dr.map((d) => [d.id_dr, d]));
  const examMap = new Map(dataset.pmrks.map((m) => [m.id_pmrks, m]));

  return {
    patientLabel: (idPsn: number) => {
      const p = patientMap.get(idPsn);
      return p ? `#${idPsn} · ${p.nma}` : `#${idPsn}`;
    },
    doctorLabel: (idDr: number) => {
      const d = doctorMap.get(idDr);
      return d ? `#${idDr} · ${d.nama}` : `#${idDr}`;
    },
    examLabel: (idPmrks: number) => {
      const m = examMap.get(idPmrks);
      if (!m) return `#${idPmrks}`;
      const pName = patientMap.get(m.id_psn)?.nma ?? `Pasien #${m.id_psn}`;
      return `#${idPmrks} · ${pName}`;
    },
  };
}

export function getInitialFormValues(
  table: DbTableName,
  dataset: DatabaseDataset
): FormValues | null {
  const today = new Date().toISOString().slice(0, 10);
  const nowDt = toDateTimeLocalInput();

  switch (table) {
    case 'dr':
      return { nama: '', sps: '', no_str: '', no_telp: '' };
    case 'psn':
      return {
        nma: '',
        tgl_lhr: '',
        jns_klmn: 'Laki-laki',
        almt: '',
        ktk_wli: '',
        tgl_msk: today,
      };
    case 'pmrks':
      return {
        id_psn: dataset.psn[0] ? String(dataset.psn[0].id_psn) : '',
        id_dr: dataset.dr[0] ? String(dataset.dr[0].id_dr) : '',
        tgl: nowDt,
        dgns: '',
        cttn: '',
      };
    case 's_trp':
      return {
        id_psn: dataset.psn[0] ? String(dataset.psn[0].id_psn) : '',
        tgl: nowDt,
        jns_trp: '',
        nm_trps: '',
        cat_prog: '',
      };
    case 'rsp':
      return {
        id_pmrks: dataset.pmrks[0] ? String(dataset.pmrks[0].id_pmrks) : '',
        nm_obt: '',
        dss: '',
        ket: '',
      };
    case 'profiles':
      return null;
  }
}

export function getEditFormValues(
  table: DbTableName,
  row: Dokter | Pasien | Pemeriksaan | Terapi | Resep | Profile
): FormValues {
  switch (table) {
    case 'dr': {
      const r = row as Dokter;
      return {
        nama: r.nama,
        sps: r.sps ?? '',
        no_str: r.no_str,
        no_telp: r.no_telp ?? '',
      };
    }
    case 'psn': {
      const r = row as Pasien;
      return {
        nma: r.nma,
        tgl_lhr: toDateInputValue(r.tgl_lhr),
        jns_klmn: r.jns_klmn ?? 'Laki-laki',
        almt: r.almt ?? '',
        ktk_wli: r.ktk_wli ?? '',
        tgl_msk: toDateInputValue(r.tgl_msk),
      };
    }
    case 'pmrks': {
      const r = row as Pemeriksaan;
      return {
        id_psn: String(r.id_psn),
        id_dr: String(r.id_dr),
        tgl: toDateTimeLocalInput(r.tgl),
        dgns: r.dgns,
        cttn: r.cttn ?? '',
      };
    }
    case 's_trp': {
      const r = row as Terapi;
      return {
        id_psn: String(r.id_psn),
        tgl: toDateTimeLocalInput(r.tgl),
        jns_trp: r.jns_trp ?? '',
        nm_trps: r.nm_trps ?? '',
        cat_prog: r.cat_prog ?? '',
      };
    }
    case 'rsp': {
      const r = row as Resep;
      return {
        id_pmrks: String(r.id_pmrks),
        nm_obt: r.nm_obt,
        dss: r.dss ?? '',
        ket: r.ket ?? '',
      };
    }
    case 'profiles': {
      const r = row as Profile;
      return {
        full_name: r.full_name,
        role: r.role,
        id_dr: r.id_dr ? String(r.id_dr) : '',
      };
    }
  }
}

export { formatNoRM, formatTanggal, formatTanggalWaktu };
