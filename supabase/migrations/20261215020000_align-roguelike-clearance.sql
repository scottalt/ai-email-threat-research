BEGIN;
SET LOCAL search_path = public, pg_catalog;

CREATE OR REPLACE FUNCTION increment_roguelike_clearance(player_id UUID, amount INT)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  UPDATE players
  SET roguelike_clearance = GREATEST(0, roguelike_clearance + amount)
  WHERE id = player_id;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_roguelike_clearance(uuid, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_roguelike_clearance(uuid, integer)
  TO service_role;
COMMIT;
