CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
REVOKE ALL ON SCHEMA private FROM anon;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.get_my_role()
RETURNS VARCHAR
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = (SELECT auth.uid())
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION private.get_my_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.get_my_role() FROM anon;
GRANT EXECUTE ON FUNCTION private.get_my_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS VARCHAR
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = private, public
AS $$
  SELECT private.get_my_role();
$$;

CREATE OR REPLACE FUNCTION public.create_pemeriksaan_with_resep(
  p_id_psn INT,
  p_id_dr INT,
  p_tgl TIMESTAMPTZ,
  p_dgns TEXT,
  p_cttn TEXT,
  p_resep JSONB
)
RETURNS INT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_uid UUID;
  v_role VARCHAR(20);
  v_profile_id_dr INT;
  v_id_pmrks INT;
  v_item JSONB;
  v_nm_obt TEXT;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: pengguna belum terautentikasi' USING ERRCODE = '42501';
  END IF;

  SELECT role, id_dr
  INTO v_role, v_profile_id_dr
  FROM public.profiles
  WHERE id = v_uid;

  IF v_role IS NULL OR v_role NOT IN ('admin', 'dokter') THEN
    RAISE EXCEPTION 'Akses ditolak: hanya admin atau dokter yang dapat mencatat pemeriksaan' USING ERRCODE = '42501';
  END IF;

  IF v_role = 'dokter' AND v_profile_id_dr IS NOT NULL AND p_id_dr <> v_profile_id_dr THEN
    RAISE EXCEPTION 'Akses ditolak: dokter hanya dapat mencatat pemeriksaan atas nama dirinya sendiri' USING ERRCODE = '42501';
  END IF;

  IF NULLIF(BTRIM(COALESCE(p_dgns, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Diagnosis klinis wajib diisi' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.pmrks (id_psn, id_dr, tgl, dgns, cttn)
  VALUES (
    p_id_psn,
    p_id_dr,
    COALESCE(p_tgl, NOW()),
    BTRIM(p_dgns),
    NULLIF(BTRIM(COALESCE(p_cttn, '')), '')
  )
  RETURNING id_pmrks INTO v_id_pmrks;

  IF p_resep IS NOT NULL THEN
    IF jsonb_typeof(p_resep) <> 'array' THEN
      RAISE EXCEPTION 'Format daftar resep tidak valid' USING ERRCODE = '22023';
    END IF;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_resep)
    LOOP
      v_nm_obt := NULLIF(BTRIM(COALESCE(v_item->>'nm_obt', '')), '');
      IF v_nm_obt IS NULL THEN
        RAISE EXCEPTION 'Nama obat pada resep wajib diisi' USING ERRCODE = '22023';
      END IF;

      INSERT INTO public.rsp (id_pmrks, nm_obt, dss, ket)
      VALUES (
        v_id_pmrks,
        LEFT(v_nm_obt, 100),
        NULLIF(LEFT(BTRIM(COALESCE(v_item->>'dss', '')), 50), ''),
        NULLIF(LEFT(BTRIM(COALESCE(v_item->>'ket', '')), 100), '')
      );
    END LOOP;
  END IF;

  RETURN v_id_pmrks;
END;
$$;
