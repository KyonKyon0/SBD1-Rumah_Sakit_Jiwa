-- 1. Extend profiles table for patient portal link
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS id_psn INTEGER NULL REFERENCES public.psn(id_psn) ON UPDATE CASCADE ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_id_psn ON public.profiles (id_psn);

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('admin', 'dokter', 'terapis', 'pasien'));

-- 2. Helper function get_my_psn_id (zero security advisor warnings via private schema wrapper)
CREATE OR REPLACE FUNCTION private.get_my_psn_id()
RETURNS INT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id_psn
  FROM public.profiles
  WHERE id = (SELECT auth.uid())
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION private.get_my_psn_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.get_my_psn_id() FROM anon;
GRANT EXECUTE ON FUNCTION private.get_my_psn_id() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_psn_id()
RETURNS INT
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = private, public
AS $$
  SELECT private.get_my_psn_id();
$$;

REVOKE ALL ON FUNCTION public.get_my_psn_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_psn_id() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_my_psn_id() TO authenticated;

-- 3. Guard sensitive columns (role, id_dr, id_psn) from self-modification
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = private, public
AS $$
BEGIN
  IF (
    NEW.role IS DISTINCT FROM OLD.role
    OR NEW.id_dr IS DISTINCT FROM OLD.id_dr
    OR NEW.id_psn IS DISTINCT FROM OLD.id_psn
  ) AND COALESCE(private.get_my_role(), '') <> 'admin' THEN
    RAISE EXCEPTION 'Akses ditolak: hanya administrator yang dapat mengubah peran atau tautan profil' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

-- 4. Update SELECT RLS policies to support 'pasien' strictly on own records
ALTER POLICY dr_select_policy ON public.dr
  USING ((SELECT public.get_my_role()) IN ('admin', 'dokter', 'pasien'));

ALTER POLICY psn_select_policy ON public.psn
  USING (
    ((SELECT public.get_my_role()) IN ('admin', 'dokter', 'terapis'))
    OR (
      (SELECT public.get_my_role()) = 'pasien'
      AND id_psn = (SELECT public.get_my_psn_id())
    )
  );

ALTER POLICY pmrks_select_policy ON public.pmrks
  USING (
    ((SELECT public.get_my_role()) IN ('admin', 'dokter', 'terapis'))
    OR (
      (SELECT public.get_my_role()) = 'pasien'
      AND id_psn = (SELECT public.get_my_psn_id())
    )
  );

ALTER POLICY s_trp_select_policy ON public.s_trp
  USING (
    ((SELECT public.get_my_role()) IN ('admin', 'dokter', 'terapis'))
    OR (
      (SELECT public.get_my_role()) = 'pasien'
      AND id_psn = (SELECT public.get_my_psn_id())
    )
  );

ALTER POLICY rsp_select_policy ON public.rsp
  USING (
    ((SELECT public.get_my_role()) IN ('admin', 'dokter'))
    OR (
      (SELECT public.get_my_role()) = 'pasien'
      AND EXISTS (
        SELECT 1
        FROM public.pmrks
        WHERE pmrks.id_pmrks = rsp.id_pmrks
          AND pmrks.id_psn = (SELECT public.get_my_psn_id())
      )
    )
  );
