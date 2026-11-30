CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = private, public
AS $$
BEGIN
  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.id_dr IS DISTINCT FROM OLD.id_dr)
     AND COALESCE(private.get_my_role(), '') <> 'admin' THEN
    RAISE EXCEPTION 'Akses ditolak: hanya administrator yang dapat mengubah peran atau tautan dokter' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_profile_sensitive_columns() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_profile_sensitive_columns() FROM anon;
REVOKE ALL ON FUNCTION public.guard_profile_sensitive_columns() FROM authenticated;

CREATE OR REPLACE TRIGGER trg_guard_profile_sensitive_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_sensitive_columns();

ALTER POLICY profiles_update_policy ON public.profiles
  USING ((id = (SELECT auth.uid())) OR ((SELECT public.get_my_role()) = 'admin'))
  WITH CHECK (
    ((SELECT public.get_my_role()) = 'admin')
    OR (
      id = (SELECT auth.uid())
      AND role = (SELECT public.get_my_role())
    )
  );
