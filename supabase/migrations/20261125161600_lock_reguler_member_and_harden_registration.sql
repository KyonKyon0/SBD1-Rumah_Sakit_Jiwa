-- Local backup of live Supabase migrations:
-- 1) lock_reguler_member_and_harden_registration
-- 2) seal_legacy_register_overload

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name VARCHAR(100);
  v_role VARCHAR(20);
  v_raw_role TEXT;
  v_raw_tgl TEXT;
  v_raw_gender TEXT;
  v_raw_ktk TEXT;
  v_raw_almt TEXT;
  v_id_psn INT := NULL;
BEGIN
  v_full_name := LEFT(
    COALESCE(
      NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), ''),
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
      'Pengguna Baru'
    ),
    100
  );

  v_raw_role := NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'role', '')), '');
  v_role := CASE
    WHEN v_raw_role = 'pasien' THEN 'pasien'
    ELSE 'pasien'
  END;

  v_raw_tgl := NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'tgl_lhr', '')), '');
  v_raw_ktk := NULLIF(LEFT(BTRIM(COALESCE(NEW.raw_user_meta_data->>'ktk_wli', '')), 20), '');
  v_raw_almt := NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'almt', '')), '');
  v_raw_gender := CASE
    WHEN NEW.raw_user_meta_data->>'jns_klmn' IN ('Laki-laki', 'Perempuan')
      THEN NEW.raw_user_meta_data->>'jns_klmn'
    ELSE 'Laki-laki'
  END;

  IF v_raw_tgl IS NOT NULL AND v_raw_tgl ~ '^\d{4}-\d{2}-\d{2}$' AND v_raw_ktk IS NOT NULL THEN
    BEGIN
      INSERT INTO public.psn (nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk)
      VALUES (
        v_full_name,
        v_raw_tgl::DATE,
        v_raw_gender,
        v_raw_almt,
        v_raw_ktk,
        CURRENT_DATE
      )
      RETURNING id_psn INTO v_id_psn;
    EXCEPTION WHEN OTHERS THEN
      v_id_psn := NULL;
    END;
  END IF;

  INSERT INTO public.profiles (id, full_name, role, id_psn, kelas_member)
  VALUES (NEW.id, v_full_name, v_role, v_id_psn, 'Reguler')
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = private, public
AS $$
BEGIN
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = private, public
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF COALESCE(auth.role(), '') = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF (COALESCE(auth.role(), '') IN ('authenticated', 'anon') OR current_user IN ('authenticated', 'anon'))
     AND COALESCE(private.get_my_role(), '') <> 'admin' THEN
    NEW.kelas_member := OLD.kelas_member;
    NEW.role := OLD.role;
    NEW.id_psn := OLD.id_psn;
    NEW.id_dr := OLD.id_dr;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_profile_privileged_fields() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.protect_profile_privileged_fields() FROM anon;
REVOKE ALL ON FUNCTION public.protect_profile_privileged_fields() FROM authenticated;

CREATE OR REPLACE TRIGGER protect_profile_privileged_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileged_fields();

REVOKE ALL ON FUNCTION public.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR, VARCHAR) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR, VARCHAR) FROM anon;
REVOKE ALL ON FUNCTION public.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR, VARCHAR) FROM authenticated;
REVOKE ALL ON FUNCTION private.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR, VARCHAR) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR, VARCHAR) FROM anon;
REVOKE ALL ON FUNCTION private.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR, VARCHAR) FROM authenticated;

CREATE OR REPLACE FUNCTION private.register_pasien_profile(
  p_user_id UUID,
  p_nma VARCHAR,
  p_tgl_lhr DATE,
  p_jns_klmn VARCHAR,
  p_almt TEXT,
  p_ktk_wli VARCHAR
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

  IF v_target_role IN ('admin', 'dokter', 'terapis') AND COALESCE(v_caller_role, '') <> 'admin' THEN
    RAISE EXCEPTION 'Akun staf tidak dapat diubah menjadi akun pasien melalui registrasi' USING ERRCODE = '42501';
  END IF;

  v_clean_name := LEFT(NULLIF(BTRIM(COALESCE(p_nma, '')), ''), 100);
  IF v_clean_name IS NULL THEN
    RAISE EXCEPTION 'Nama lengkap pasien wajib diisi' USING ERRCODE = '22023';
  END IF;

  v_gender := CASE
    WHEN p_jns_klmn IN ('Laki-laki', 'Perempuan') THEN p_jns_klmn
    ELSE 'Laki-laki'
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
  VALUES (p_user_id, v_clean_name, 'pasien', NULL, v_id_psn, 'Reguler')
  ON CONFLICT (id) DO UPDATE
  SET
    full_name = EXCLUDED.full_name,
    role = 'pasien',
    id_dr = NULL,
    id_psn = EXCLUDED.id_psn,
    kelas_member = 'Reguler';

  RETURN jsonb_build_object(
    'id_psn', v_id_psn,
    'kelas_member', 'Reguler'
  );
END;
$$;

REVOKE ALL ON FUNCTION private.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR) FROM anon;
GRANT EXECUTE ON FUNCTION private.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.register_pasien_profile(
  p_user_id UUID,
  p_nma VARCHAR,
  p_tgl_lhr DATE,
  p_jns_klmn VARCHAR,
  p_almt TEXT,
  p_ktk_wli VARCHAR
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
    p_ktk_wli
  );
END;
$$;

REVOKE ALL ON FUNCTION public.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR) FROM anon;
GRANT EXECUTE ON FUNCTION public.register_pasien_profile(UUID, VARCHAR, DATE, VARCHAR, TEXT, VARCHAR) TO authenticated, service_role;
