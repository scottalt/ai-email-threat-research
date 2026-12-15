-- Promo redemption and global feature flags use the server's service role.
REVOKE ALL PRIVILEGES ON TABLE public.promo_codes, public.app_settings
  FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Anyone can read app_settings" ON public.app_settings;
