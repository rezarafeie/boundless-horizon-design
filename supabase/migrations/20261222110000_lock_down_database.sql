-- Undo the open access of 20251118071138: visitors can no longer read or change
-- any table, and only people listed in site_admins can use the admin panel.
--
-- Works on whatever tables and policies the live database has, and can be run again.

CREATE TABLE IF NOT EXISTS public.site_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  added_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.site_admins IS
  'Who may use the admin panel. Starts empty: admin_users was writable by anyone, so its rows prove nothing.';

CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.is_site_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public.site_admins WHERE user_id = auth.uid()) $$;
REVOKE ALL ON FUNCTION private.is_site_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_site_admin() TO authenticated;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  item record;
BEGIN
  FOR item IN SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public' LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', item.policyname, item.tablename);
  END LOOP;

  FOR item IN
    SELECT relname FROM pg_class
    WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p')
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', item.relname);
    -- These belong to the edge functions alone.
    CONTINUE WHEN item.relname = 'site_admins' OR starts_with(item.relname, 'shop_');
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', item.relname);
    EXECUTE format(
      'CREATE POLICY "Site admins only" ON public.%I FOR ALL TO authenticated '
      'USING ((SELECT private.is_site_admin())) WITH CHECK ((SELECT private.is_site_admin()))',
      item.relname
    );
  END LOOP;

  -- These run with the owner's rights, so they would get around the rules above.
  FOR item IN
    SELECT oid::regprocedure AS signature FROM pg_proc
    WHERE pronamespace = 'public'::regnamespace AND prosecdef AND prokind IN ('f', 'p')
  LOOP
    EXECUTE format('REVOKE ALL ON ROUTINE %s FROM PUBLIC, anon, authenticated', item.signature);
  END LOOP;

  -- Payment receipts could be read, uploaded and deleted by anyone.
  FOR item IN
    SELECT policyname FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND concat(qual, with_check) LIKE '%manual-payment-receipts%'
  LOOP
    EXECUTE format('DROP POLICY %I ON storage.objects', item.policyname);
  END LOOP;
END $$;

UPDATE storage.buckets SET public = false WHERE id = 'manual-payment-receipts';
CREATE POLICY "Site admins read manual-payment-receipts" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'manual-payment-receipts' AND (SELECT private.is_site_admin()));
