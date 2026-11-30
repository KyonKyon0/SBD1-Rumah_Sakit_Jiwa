-- Helper: get current user's role safely
CREATE OR REPLACE FUNCTION public.get_my_role()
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

REVOKE ALL ON FUNCTION public.get_my_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_role() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;

-- Trigger: auto-insert profile on auth.users creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name VARCHAR(100);
BEGIN
  v_full_name := LEFT(
    COALESCE(
      NULLIF(BTRIM(NEW.raw_user_meta_data->>'full_name'), ''),
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
      'Pengguna Klinik'
    ),
    100
  );

  INSERT INTO public.profiles (id, full_name, role)
  VALUES (NEW.id, v_full_name, 'dokter')
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM authenticated;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ACID Transaction RPC: create pemeriksaan + resep atomically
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
SECURITY DEFINER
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

REVOKE ALL ON FUNCTION public.create_pemeriksaan_with_resep(INT, INT, TIMESTAMPTZ, TEXT, TEXT, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_pemeriksaan_with_resep(INT, INT, TIMESTAMPTZ, TEXT, TEXT, JSONB) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_pemeriksaan_with_resep(INT, INT, TIMESTAMPTZ, TEXT, TEXT, JSONB) TO authenticated;

-- Enable RLS on all 6 tables
ALTER TABLE public.dr ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.psn ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmrks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.s_trp ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rsp ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policies for public.dr (admin: full CRUD; dokter: read)
CREATE POLICY dr_select_policy ON public.dr
  FOR SELECT TO authenticated
  USING ((SELECT public.get_my_role()) IN ('admin', 'dokter'));

CREATE POLICY dr_insert_policy ON public.dr
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.get_my_role()) = 'admin');

CREATE POLICY dr_update_policy ON public.dr
  FOR UPDATE TO authenticated
  USING ((SELECT public.get_my_role()) = 'admin')
  WITH CHECK ((SELECT public.get_my_role()) = 'admin');

CREATE POLICY dr_delete_policy ON public.dr
  FOR DELETE TO authenticated
  USING ((SELECT public.get_my_role()) = 'admin');

-- Policies for public.psn (admin: full CRUD; dokter & terapis: read)
CREATE POLICY psn_select_policy ON public.psn
  FOR SELECT TO authenticated
  USING ((SELECT public.get_my_role()) IN ('admin', 'dokter', 'terapis'));

CREATE POLICY psn_insert_policy ON public.psn
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.get_my_role()) = 'admin');

CREATE POLICY psn_update_policy ON public.psn
  FOR UPDATE TO authenticated
  USING ((SELECT public.get_my_role()) = 'admin')
  WITH CHECK ((SELECT public.get_my_role()) = 'admin');

CREATE POLICY psn_delete_policy ON public.psn
  FOR DELETE TO authenticated
  USING ((SELECT public.get_my_role()) = 'admin');

-- Policies for public.pmrks (admin: full CRUD; dokter: read/insert/update; terapis: read)
CREATE POLICY pmrks_select_policy ON public.pmrks
  FOR SELECT TO authenticated
  USING ((SELECT public.get_my_role()) IN ('admin', 'dokter', 'terapis'));

CREATE POLICY pmrks_insert_policy ON public.pmrks
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.get_my_role()) IN ('admin', 'dokter'));

CREATE POLICY pmrks_update_policy ON public.pmrks
  FOR UPDATE TO authenticated
  USING ((SELECT public.get_my_role()) IN ('admin', 'dokter'))
  WITH CHECK ((SELECT public.get_my_role()) IN ('admin', 'dokter'));

CREATE POLICY pmrks_delete_policy ON public.pmrks
  FOR DELETE TO authenticated
  USING ((SELECT public.get_my_role()) = 'admin');

-- Policies for public.s_trp (admin: full CRUD; dokter: read; terapis: read/insert/update)
CREATE POLICY s_trp_select_policy ON public.s_trp
  FOR SELECT TO authenticated
  USING ((SELECT public.get_my_role()) IN ('admin', 'dokter', 'terapis'));

CREATE POLICY s_trp_insert_policy ON public.s_trp
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.get_my_role()) IN ('admin', 'terapis'));

CREATE POLICY s_trp_update_policy ON public.s_trp
  FOR UPDATE TO authenticated
  USING ((SELECT public.get_my_role()) IN ('admin', 'terapis'))
  WITH CHECK ((SELECT public.get_my_role()) IN ('admin', 'terapis'));

CREATE POLICY s_trp_delete_policy ON public.s_trp
  FOR DELETE TO authenticated
  USING ((SELECT public.get_my_role()) = 'admin');

-- Policies for public.rsp (admin: full CRUD; dokter: read/insert/update)
CREATE POLICY rsp_select_policy ON public.rsp
  FOR SELECT TO authenticated
  USING ((SELECT public.get_my_role()) IN ('admin', 'dokter'));

CREATE POLICY rsp_insert_policy ON public.rsp
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.get_my_role()) IN ('admin', 'dokter'));

CREATE POLICY rsp_update_policy ON public.rsp
  FOR UPDATE TO authenticated
  USING ((SELECT public.get_my_role()) IN ('admin', 'dokter'))
  WITH CHECK ((SELECT public.get_my_role()) IN ('admin', 'dokter'));

CREATE POLICY rsp_delete_policy ON public.rsp
  FOR DELETE TO authenticated
  USING ((SELECT public.get_my_role()) = 'admin');

-- Policies for public.profiles (self read; admin full CRUD)
CREATE POLICY profiles_select_policy ON public.profiles
  FOR SELECT TO authenticated
  USING ((id = (SELECT auth.uid())) OR ((SELECT public.get_my_role()) = 'admin'));

CREATE POLICY profiles_insert_policy ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.get_my_role()) = 'admin');

CREATE POLICY profiles_update_policy ON public.profiles
  FOR UPDATE TO authenticated
  USING ((SELECT public.get_my_role()) = 'admin')
  WITH CHECK ((SELECT public.get_my_role()) = 'admin');

CREATE POLICY profiles_delete_policy ON public.profiles
  FOR DELETE TO authenticated
  USING ((SELECT public.get_my_role()) = 'admin');
