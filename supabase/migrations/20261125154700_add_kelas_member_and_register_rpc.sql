-- 1. Add kelas_member to public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS kelas_member VARCHAR(20) NOT NULL DEFAULT 'Reguler'
  CHECK (kelas_member IN ('Reguler', 'Prioritas', 'VIP'));

-- 2. Protect kelas_member alongside role, id_dr, id_psn for non-admin direct client updates
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = private, public
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF (
    NEW.role IS DISTINCT FROM OLD.role
    OR NEW.id_dr IS DISTINCT FROM OLD.id_dr
    OR NEW.id_psn IS DISTINCT FROM OLD.id_psn
    OR NEW.kelas_member IS DISTINCT FROM OLD.kelas_member
  ) AND COALESCE(private.get_my_role(), '') <> 'admin' THEN
    RAISE EXCEPTION 'Akses ditolak: hanya administrator yang dapat mengubah peran, kelas member, atau tautan profil' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

-- 3. Atomic RPC for patient self-registration & admin-assisted patient onboarding
CREATE OR REPLACE FUNCTION private.register_pasien_profile(
  p_user_id UUID,
  p_nma VARCHAR,
  p_tgl_lhr DATE,
  p_jns_klmn VARCHAR,
  p_almt TEXT,
  p_ktk_wli VARCHAR,
  p_kelas_member VARCHAR DEFAULT 'Reguler'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_uid UUID;
  v_caller_role VARCHAR(20);
  v_target_role VARCHAR(20);
  v_target_psn INT;
  v_kelas VARCHAR(20);
  v_id_psn INT;
  v_clean_name VARCHAR(100);
  v_gender VARCHAR(10);
BEGIN
  v_caller_uid := auth.uid();

  IF current_user IN ('authenticated', 'anon') THEN
    IF v_caller_uid IS NULL THEN
      RAISE EXCEPTION 'Akses ditolak: pengguna belum terautentikasi' USING ERRCODE = '42501';
    END IF;

    SELECT role INTO v_caller_role
    FROM public.profiles
    WHERE id = v_caller_uid;

    IF p_user_id <> v_caller_uid AND COALESCE(v_caller_role, '') <> 'admin' THEN
      RAISE EXCEPTION 'Akses ditolak: tidak berwenang mendaftarkan akun pengguna lain' USING ERRCODE = '42501';
    END IF;
  END IF;

  SELECT role, id_psn INTO v_target_role, v_target_psn
  FROM public.profiles
  WHERE id = p_user_id;

  IF v_target_role = 'admin' THEN
    RAISE EXCEPTION 'Akun administrator tidak dapat diubah menjadi akun pasien melalui registrasi' USING ERRCODE = '42501';
  END IF;

  v_clean_name := LEFT(NULLIF(BTRIM(COALESCE(p_nma, '')), ''), 100);
  IF v_clean_name IS NULL THEN
    RAISE EXCEPTION 'Nama lengkap pasien wajib diisi' USING ERRCODE = '22023';
  END IF;

  v_gender := CASE
    WHEN p_jns_klmn IN ('Laki-laki', 'Perempuan') THEN p_jns_klmn
    ELSE 'Laki-laki'
  END;

  v_kelas := CASE
    WHEN p_kelas_member IN ('Reguler', 'Prioritas', 'VIP') THEN p_kelas_member
    ELSE 'Reguler'
  END;

  IF v_target_psn IS NOT NULL THEN
    UPDATE public.psn
    SET
      nma = v_clean_name,
      tgl_lhr = p_tgl_lhr,
      jns_klmn = v_gender,
      almt = NULLIF(BTRIM(COALESCE(p_almt, '')), ''),
      ktk_wli = NULLIF(LEFT(BTRIM(COALESCE(p_ktk_wli, '')), 20), '')
    WHERE id_psn = v_target_psn;

    v_id_psn := v_target_psn;
  ELSE
    INSERT INTO public.psn (nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk)
    VALUES (
      v_clean_name,
      p_tgl_lhr,
      v_gender,
      NULLIF(BTRIM(COALESCE(p_almt, '')), ''),
      NULLIF(LEFT(BTRIM(COALESCE(p_ktk_wli, '')), 20), ''),
      CURRENT_DATE
    )
    RETURNING id_psn INTO v_id_psn;
  END IF;

  INSERT INTO public.profiles (id, full_name, role, id_dr, id_psn, kelas_member)
  VALUES (p_user_id, v_clean_name, 'pasien', NULL, v_id_psn, v_kelas)
  ON CONFLICT (id) DO UPDATE
  SET
    full_name = EXCLUDED.full_name,
    role = 'pasien',
    id_dr = NULL,
    id_psn = EXCLUDED.id_psn,
    kelas_member = EXCLUDED.kelas_member;

  RETURN jsonb_build_object(
    'id_psn', v_id_psn,
    'kelas_member', v_kelas
  );
END;
$$;

REVOKE ALL ON FUNCTION private.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR, VARCHAR) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR, VARCHAR) FROM anon;
GRANT EXECUTE ON FUNCTION private.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR, VARCHAR) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.register_pasien_profile(
  p_user_id UUID,
  p_nma VARCHAR,
  p_tgl_lhr DATE,
  p_jns_klmn VARCHAR,
  p_almt TEXT,
  p_ktk_wli VARCHAR,
  p_kelas_member VARCHAR DEFAULT 'Reguler'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = private, public
AS $$
BEGIN
  RETURN private.register_pasien_profile(
    p_user_id,
    p_nma,
    p_tgl_lhr,
    p_jns_klmn,
    p_almt,
    p_ktk_wli,
    p_kelas_member
  );
END;
$$;

REVOKE ALL ON FUNCTION public.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR, VARCHAR) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR, VARCHAR) FROM anon;
GRANT EXECUTE ON FUNCTION public.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR, VARCHAR) TO authenticated, service_role;

-- 4. Update existing patient profiles (if any) with varied sample tiers
WITH ranked_patients AS (
  SELECT
    id,
    ROW_NUMBER() OVER (ORDER BY created_at ASC) AS rn
  FROM public.profiles
  WHERE role = 'pasien'
)
UPDATE public.profiles p
SET kelas_member = CASE (rp.rn % 3)
  WHEN 1 THEN 'Reguler'
  WHEN 2 THEN 'Prioritas'
  ELSE 'VIP'
END
FROM ranked_patients rp
WHERE p.id = rp.id;
