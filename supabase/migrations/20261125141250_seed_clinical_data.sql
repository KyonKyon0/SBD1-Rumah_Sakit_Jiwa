DO $$
DECLARE
  v_dr1 INT;
  v_dr2 INT;
  v_dr3 INT;
  v_psn1 INT;
  v_psn2 INT;
  v_psn3 INT;
  v_psn4 INT;
  v_psn5 INT;
  v_pm1 INT;
  v_pm2 INT;
  v_pm3 INT;
  v_pm4 INT;
  v_pm5 INT;
  v_pm6 INT;
BEGIN
  IF EXISTS (SELECT 1 FROM public.dr LIMIT 1) THEN
    RETURN;
  END IF;

  INSERT INTO public.dr (nama, sps, no_str, no_telp)
  VALUES ('dr. Hendra Wijaya, Sp.KJ', 'Psikiatri Dewasa', 'STR-31114012018001', '081234567801')
  RETURNING id_dr INTO v_dr1;

  INSERT INTO public.dr (nama, sps, no_str, no_telp)
  VALUES ('dr. Ratna Kusuma, Sp.KJ(K)', 'Psikiatri Anak & Remaja', 'STR-31214012019002', '081234567802')
  RETURNING id_dr INTO v_dr2;

  INSERT INTO public.dr (nama, sps, no_str, no_telp)
  VALUES ('dr. Bagas Pratama, Sp.N', 'Neurologi Klinis', 'STR-31114022020003', '081234567803')
  RETURNING id_dr INTO v_dr3;

  INSERT INTO public.psn (nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk)
  VALUES ('Ahmad Fauzan', '1992-04-15', 'Laki-laki', 'Jl. Merdeka No. 18, Bandung', '081322110001', CURRENT_DATE - INTERVAL '45 days')
  RETURNING id_psn INTO v_psn1;

  INSERT INTO public.psn (nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk)
  VALUES ('Siti Nurhaliza', '1998-09-22', 'Perempuan', 'Jl. Cihampelas No. 42, Bandung', '081322110002', CURRENT_DATE - INTERVAL '30 days')
  RETURNING id_psn INTO v_psn2;

  INSERT INTO public.psn (nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk)
  VALUES ('Budi Santoso', '1985-11-08', 'Laki-laki', 'Jl. Soekarno Hatta No. 105, Cimahi', '081322110003', CURRENT_DATE - INTERVAL '20 days')
  RETURNING id_psn INTO v_psn3;

  INSERT INTO public.psn (nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk)
  VALUES ('Dewi Anggraini', '2004-02-19', 'Perempuan', 'Jl. Dago Pakar No. 7, Bandung', '081322110004', CURRENT_DATE - INTERVAL '12 days')
  RETURNING id_psn INTO v_psn4;

  INSERT INTO public.psn (nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk)
  VALUES ('Rizky Ramadhan', '1990-07-03', 'Laki-laki', 'Jl. Buah Batu No. 88, Bandung', '081322110005', CURRENT_DATE - INTERVAL '5 days')
  RETURNING id_psn INTO v_psn5;

  INSERT INTO public.pmrks (id_psn, id_dr, tgl, dgns, cttn)
  VALUES (v_psn1, v_dr1, NOW() - INTERVAL '14 days', 'Gangguan Kecemasan Menyeluruh (F41.1)', 'Pasien mengeluh sulit tidur dan jantung berdebar. Edukasi manajemen stres.')
  RETURNING id_pmrks INTO v_pm1;

  INSERT INTO public.pmrks (id_psn, id_dr, tgl, dgns, cttn)
  VALUES (v_psn2, v_dr2, NOW() - INTERVAL '10 days', 'Episode Depresif Sedang (F32.1)', 'Mood mulai membaik setelah konseling awal. Lanjutkan terapi perilaku kognitif.')
  RETURNING id_pmrks INTO v_pm2;

  INSERT INTO public.pmrks (id_psn, id_dr, tgl, dgns, cttn)
  VALUES (v_psn3, v_dr3, NOW() - INTERVAL '7 days', 'Insomnia Non-Organik (F51.0)', 'Evaluasi higienitas tidur dan pengurangan kafein sore hari.')
  RETURNING id_pmrks INTO v_pm3;

  INSERT INTO public.pmrks (id_psn, id_dr, tgl, dgns, cttn)
  VALUES (v_psn4, v_dr2, NOW() - INTERVAL '3 days', 'Gangguan Penyesuaian (F43.2)', 'Adaptasi lingkungan kampus, respons baik terhadap sesi dukungan psikososial.')
  RETURNING id_pmrks INTO v_pm4;

  INSERT INTO public.pmrks (id_psn, id_dr, tgl, dgns, cttn)
  VALUES (v_psn5, v_dr1, NOW() - INTERVAL '1 day', 'Gangguan Panik (F41.0)', 'Frekuensi serangan panik menurun dari 3x/minggu menjadi 1x/minggu.')
  RETURNING id_pmrks INTO v_pm5;

  INSERT INTO public.pmrks (id_psn, id_dr, tgl, dgns, cttn)
  VALUES (v_psn1, v_dr1, NOW(), 'Kontrol Gangguan Kecemasan Menyeluruh (F41.1)', 'Kualitas tidur meningkat menjadi 6-7 jam per malam. Lanjutkan dosis pemeliharaan.')
  RETURNING id_pmrks INTO v_pm6;

  INSERT INTO public.s_trp (id_psn, tgl, jns_trp, nm_trps, cat_prog) VALUES
  (v_psn1, NOW() - INTERVAL '12 days', 'Cognitive Behavioral Therapy (CBT)', 'Ns. Maya Putri, S.Kep', 'Pasien kooperatif, mampu mengidentifikasi pemicu kecemasan utama.'),
  (v_psn2, NOW() - INTERVAL '8 days', 'Psikoterapi Suportif', 'Nadia Larasati, M.Psi', 'Ekspresi emosi lebih terbuka, mulai menyusun rutinitas harian.'),
  (v_psn3, NOW() - INTERVAL '5 days', 'Terapi Relaksasi Otot Progresif', 'Dimas Prasetyo, S.Psi', 'Teknik pernapasan diafragma dikuasai dengan baik.'),
  (v_psn4, NOW() - INTERVAL '2 days', 'Konseling Remaja & Keluarga', 'Nadia Larasati, M.Psi', 'Komunikasi dengan orang tua menunjukkan perbaikan signifikan.'),
  (v_psn5, NOW() - INTERVAL '1 day', 'Desensitisasi Sistematis', 'Ns. Maya Putri, S.Kep', 'Skala kecemasan turun dari 8/10 menjadi 5/10 saat paparan bertahap.'),
  (v_psn1, NOW(), 'Cognitive Behavioral Therapy (CBT)', 'Ns. Maya Putri, S.Kep', 'Stabil dan tidur membaik; lanjutkan latihan jurnal pikiran.');

  INSERT INTO public.rsp (id_pmrks, nm_obt, dss, ket) VALUES
  (v_pm1, 'Sertraline 50 mg', '1 x 1 tablet', 'Diminum pagi hari sesudah makan'),
  (v_pm1, 'Alprazolam 0.5 mg', '1 x 1 tablet', 'Bila perlu saat serangan cemas akut'),
  (v_pm2, 'Fluoxetine 20 mg', '1 x 1 kapsul', 'Diminum pagi hari sesudah sarapan'),
  (v_pm2, 'Vitamin B Kompleks', '1 x 1 tablet', 'Diminum pagi hari'),
  (v_pm3, 'Zolpidem 5 mg', '1 x 1 tablet', 'Diminum 30 menit sebelum tidur (maks 14 hari)'),
  (v_pm3, 'Magnesium Glycinate 200 mg', '1 x 1 tablet', 'Diminum malam hari'),
  (v_pm4, 'Escitalopram 10 mg', '1 x 1/2 tablet', 'Minggu pertama 5 mg pagi hari'),
  (v_pm5, 'Sertraline 50 mg', '1 x 1 tablet', 'Diminum pagi hari secara rutin'),
  (v_pm5, 'Propranolol 10 mg', '2 x 1 tablet', 'Pagi dan sore bila berdebar'),
  (v_pm6, 'Sertraline 50 mg', '1 x 1 tablet', 'Lanjutkan pagi hari sesudah makan');
END $$;
