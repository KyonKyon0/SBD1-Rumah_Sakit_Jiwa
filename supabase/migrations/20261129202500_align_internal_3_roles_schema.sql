-- Fase 1: Penyelarasan Skema & RLS Khusus 3 Pengguna Internal (admin, dokter, terapis)
-- Menghapus modul portal pasien, id_psn, kelas_member, serta fungsi/policy terkait pasien.

-- 1. Hapus baris profiles dengan role = 'pasien'
DELETE FROM public.profiles
WHERE role = 'pasien';

-- 2. Hapus fungsi/RPC registrasi pasien & helper get_my_psn_id (semua overload)
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT n.nspname AS schema_name, p.proname AS func_name, pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname IN ('public', 'private')
      AND p.proname IN ('register_pasien_profile', 'get_my_psn_id')
  LOOP
    EXECUTE format('DROP FUNCTION IF EXISTS %I.%I(%s) CASCADE;', r.schema_name, r.func_name, r.args);
  END LOOP;
END $$;

-- 3. Hapus trigger lama jika ada & bersihkan kolom/index pasien pada public.profiles
DROP TRIGGER IF EXISTS guard_profile_sensitive_columns ON public.profiles;
DROP FUNCTION IF EXISTS public.guard_profile_sensitive_columns() CASCADE;

DROP INDEX IF EXISTS public.idx_profiles_id_psn;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_id_psn_fkey,
  DROP CONSTRAINT IF EXISTS profiles_kelas_member_check,
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  DROP COLUMN IF EXISTS id_psn,
  DROP COLUMN IF EXISTS kelas_member;

UPDATE public.profiles
SET role = 'terapis'
WHERE role IS NULL OR role NOT IN ('admin', 'dokter', 'terapis');

ALTER TABLE public.profiles
  ALTER COLUMN role SET DEFAULT 'terapis';

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('admin', 'dokter', 'terapis'));

-- 4. Pastikan seluruh FK pada pmrks, s_trp, rsp memakai ON UPDATE CASCADE ON DELETE RESTRICT
ALTER TABLE public.pmrks
  DROP CONSTRAINT IF EXISTS pmrks_id_psn_fkey,
  DROP CONSTRAINT IF EXISTS pmrks_id_dr_fkey;

ALTER TABLE public.pmrks
  ADD CONSTRAINT pmrks_id_psn_fkey FOREIGN KEY (id_psn) REFERENCES public.psn(id_psn) ON UPDATE CASCADE ON DELETE RESTRICT,
  ADD CONSTRAINT pmrks_id_dr_fkey FOREIGN KEY (id_dr) REFERENCES public.dr(id_dr) ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE public.s_trp
  DROP CONSTRAINT IF EXISTS s_trp_id_psn_fkey;

ALTER TABLE public.s_trp
  ADD CONSTRAINT s_trp_id_psn_fkey FOREIGN KEY (id_psn) REFERENCES public.psn(id_psn) ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE public.rsp
  DROP CONSTRAINT IF EXISTS rsp_id_pmrks_fkey;

ALTER TABLE public.rsp
  ADD CONSTRAINT rsp_id_pmrks_fkey FOREIGN KEY (id_pmrks) REFERENCES public.pmrks(id_pmrks) ON UPDATE CASCADE ON DELETE RESTRICT;

-- 5. Perbarui handle_new_user() khusus 3 peran staf internal (default: 'terapis')
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name VARCHAR(100);
  v_raw_role TEXT;
  v_role VARCHAR(20);
BEGIN
  v_full_name := LEFT(
    COALESCE(
      NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), ''),
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
      'Staf Klinik'
    ),
    100
  );

  v_raw_role := NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'role', '')), '');
  v_role := CASE
    WHEN v_raw_role IN ('admin', 'dokter', 'terapis') THEN v_raw_role
    ELSE 'terapis'
  END;

  INSERT INTO public.profiles (id, full_name, role)
  VALUES (NEW.id, v_full_name, v_role)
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

-- 6. Perbarui protect_profile_privileged_fields() tanpa id_psn / kelas_member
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

  IF COALESCE(private.get_my_role(), '') <> 'admin' THEN
    NEW.role := OLD.role;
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

-- 7. Selaraskan RLS 3 Peran Internal (admin, dokter, terapis)
-- dr: admin CRUD, dokter baca
DROP POLICY IF EXISTS dr_select_policy ON public.dr;
DROP POLICY IF EXISTS dr_insert_policy ON public.dr;
DROP POLICY IF EXISTS dr_update_policy ON public.dr;
DROP POLICY IF EXISTS dr_delete_policy ON public.dr;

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

-- psn: admin CRUD, dokter & terapis baca
DROP POLICY IF EXISTS psn_select_policy ON public.psn;
DROP POLICY IF EXISTS psn_insert_policy ON public.psn;
DROP POLICY IF EXISTS psn_update_policy ON public.psn;
DROP POLICY IF EXISTS psn_delete_policy ON public.psn;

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

-- pmrks: admin baca/operasional CRUD, dokter CRUD, terapis baca saja
DROP POLICY IF EXISTS pmrks_select_policy ON public.pmrks;
DROP POLICY IF EXISTS pmrks_insert_policy ON public.pmrks;
DROP POLICY IF EXISTS pmrks_update_policy ON public.pmrks;
DROP POLICY IF EXISTS pmrks_delete_policy ON public.pmrks;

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
  USING ((SELECT public.get_my_role()) IN ('admin', 'dokter'));

-- s_trp: admin baca/operasional CRUD, dokter baca, terapis CRUD penuh
DROP POLICY IF EXISTS s_trp_select_policy ON public.s_trp;
DROP POLICY IF EXISTS s_trp_insert_policy ON public.s_trp;
DROP POLICY IF EXISTS s_trp_update_policy ON public.s_trp;
DROP POLICY IF EXISTS s_trp_delete_policy ON public.s_trp;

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
  USING ((SELECT public.get_my_role()) IN ('admin', 'terapis'));

-- rsp: admin baca/operasional CRUD, dokter CRUD penuh (terapis tanpa akses)
DROP POLICY IF EXISTS rsp_select_policy ON public.rsp;
DROP POLICY IF EXISTS rsp_insert_policy ON public.rsp;
DROP POLICY IF EXISTS rsp_update_policy ON public.rsp;
DROP POLICY IF EXISTS rsp_delete_policy ON public.rsp;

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
  USING ((SELECT public.get_my_role()) IN ('admin', 'dokter'));

-- profiles: self read + self update nama/avatar (dijaga trigger), admin full CRUD
DROP POLICY IF EXISTS profiles_select_policy ON public.profiles;
DROP POLICY IF EXISTS profiles_insert_policy ON public.profiles;
DROP POLICY IF EXISTS profiles_update_policy ON public.profiles;
DROP POLICY IF EXISTS profiles_delete_policy ON public.profiles;

CREATE POLICY profiles_select_policy ON public.profiles
  FOR SELECT TO authenticated
  USING ((id = (SELECT auth.uid())) OR ((SELECT public.get_my_role()) = 'admin'));

CREATE POLICY profiles_insert_policy ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.get_my_role()) = 'admin');

CREATE POLICY profiles_update_policy ON public.profiles
  FOR UPDATE TO authenticated
  USING ((id = (SELECT auth.uid())) OR ((SELECT public.get_my_role()) = 'admin'))
  WITH CHECK ((id = (SELECT auth.uid())) OR ((SELECT public.get_my_role()) = 'admin'));

CREATE POLICY profiles_delete_policy ON public.profiles
  FOR DELETE TO authenticated
  USING ((SELECT public.get_my_role()) = 'admin');
