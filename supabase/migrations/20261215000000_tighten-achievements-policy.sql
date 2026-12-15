ALTER POLICY "Service role can manage achievements"
  ON public.player_achievements TO service_role;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.player_achievements FROM anon, authenticated;
