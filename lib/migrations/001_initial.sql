CREATE TABLE IF NOT EXISTS seasons (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(64)  NOT NULL,
  start_date TIMESTAMPTZ  NOT NULL,
  end_date   TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS players (
  id              SERIAL PRIMARY KEY,
  steam_id        VARCHAR(17)  UNIQUE,
  eos_id          VARCHAR(64)  UNIQUE,
  name            VARCHAR(128) NOT NULL,
  first_seen      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  last_seen       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  total_matches   INT NOT NULL DEFAULT 0,
  total_kills     INT NOT NULL DEFAULT 0,
  total_deaths    INT NOT NULL DEFAULT 0,
  total_revives   INT NOT NULL DEFAULT 0,
  total_wounds    INT NOT NULL DEFAULT 0,
  total_teamkills INT NOT NULL DEFAULT 0,
  total_wins      INT NOT NULL DEFAULT 0,
  total_sl_matches INT NOT NULL DEFAULT 0,
  total_sl_wins   INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS matches (
  id               SERIAL PRIMARY KEY,
  server_id        VARCHAR(64),
  map              VARCHAR(128),
  layer            VARCHAR(128),
  gamemode         VARCHAR(64),
  team1_name       VARCHAR(128),
  team2_name       VARCHAR(128),
  team1_tickets    INT,
  team2_tickets    INT,
  winner           INT,
  duration_minutes INT,
  started_at       TIMESTAMPTZ,
  ended_at         TIMESTAMPTZ,
  player_count     INT,
  is_seed          BOOLEAN NOT NULL DEFAULT FALSE,
  season_id        INT REFERENCES seasons(id)
);

CREATE INDEX IF NOT EXISTS idx_matches_ended_at  ON matches(ended_at);
CREATE INDEX IF NOT EXISTS idx_matches_season_id ON matches(season_id);
CREATE INDEX IF NOT EXISTS idx_matches_map       ON matches(map);

CREATE TABLE IF NOT EXISTS player_match_stats (
  id             SERIAL PRIMARY KEY,
  match_id       INT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id      INT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  team           INT,
  squad_name     VARCHAR(64),
  role           VARCHAR(64),
  kills          INT NOT NULL DEFAULT 0,
  deaths         INT NOT NULL DEFAULT 0,
  revives        INT NOT NULL DEFAULT 0,
  revived        INT NOT NULL DEFAULT 0,
  teamkills      INT NOT NULL DEFAULT 0,
  teamkilled     INT NOT NULL DEFAULT 0,
  wounds         INT NOT NULL DEFAULT 0,
  is_squad_leader BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE(match_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_pms_match_id  ON player_match_stats(match_id);
CREATE INDEX IF NOT EXISTS idx_pms_player_id ON player_match_stats(player_id);

CREATE TABLE IF NOT EXISTS kill_events (
  id          SERIAL PRIMARY KEY,
  match_id    INT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  attacker_id INT REFERENCES players(id) ON DELETE SET NULL,
  victim_id   INT REFERENCES players(id) ON DELETE SET NULL,
  weapon      VARCHAR(128),
  is_teamkill BOOLEAN NOT NULL DEFAULT FALSE,
  timestamp   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ke_match_id    ON kill_events(match_id);
CREATE INDEX IF NOT EXISTS idx_ke_attacker_id ON kill_events(attacker_id);
CREATE INDEX IF NOT EXISTS idx_ke_victim_id   ON kill_events(victim_id);

CREATE TABLE IF NOT EXISTS badges (
  id          SERIAL PRIMARY KEY,
  key         VARCHAR(64)  UNIQUE NOT NULL,
  name        VARCHAR(64)  NOT NULL,
  description VARCHAR(256) NOT NULL,
  category    VARCHAR(32)  NOT NULL
);

CREATE TABLE IF NOT EXISTS player_badges (
  id         SERIAL PRIMARY KEY,
  player_id  INT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  badge_id   INT NOT NULL REFERENCES badges(id),
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  season_id  INT,
  UNIQUE(player_id, badge_id, season_id)
);
