ALTER TABLE matches ADD COLUMN IF NOT EXISTS game_server_match_id INT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_matches_server_gs_id
  ON matches(server_id, game_server_match_id)
  WHERE server_id IS NOT NULL AND game_server_match_id IS NOT NULL;
