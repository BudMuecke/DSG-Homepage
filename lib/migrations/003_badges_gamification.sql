-- Badge definitions seed
INSERT INTO badges (key, name, description, category) VALUES
-- Milestone: Kills
('kills_100',   '100 Kills',    'Erreiche 100 Kills gesamt',    'milestone'),
('kills_500',   '500 Kills',    'Erreiche 500 Kills gesamt',    'milestone'),
('kills_1000',  '1.000 Kills',  'Erreiche 1.000 Kills gesamt',  'milestone'),
('kills_2500',  '2.500 Kills',  'Erreiche 2.500 Kills gesamt',  'milestone'),
('kills_5000',  '5.000 Kills',  'Erreiche 5.000 Kills gesamt',  'milestone'),
-- Milestone: Revives
('revives_50',   '50 Heilungen',    'Erreiche 50 Heilungen gesamt',    'milestone'),
('revives_200',  '200 Heilungen',   'Erreiche 200 Heilungen gesamt',   'milestone'),
('revives_500',  '500 Heilungen',   'Erreiche 500 Heilungen gesamt',   'milestone'),
('revives_1000', '1.000 Heilungen', 'Erreiche 1.000 Heilungen gesamt', 'milestone'),
-- Milestone: Matches
('matches_10',  '10 Matches',  'Spiele 10 Matches',   'milestone'),
('matches_50',  '50 Matches',  'Spiele 50 Matches',   'milestone'),
('matches_100', '100 Matches', 'Spiele 100 Matches',  'milestone'),
('matches_250', 'Dauergast',   'Spiele 250 Matches',  'milestone'),
-- Milestone: Wins
('wins_10',  '10 Siege',  'Gewinne 10 Matches',  'milestone'),
('wins_50',  '50 Siege',  'Gewinne 50 Matches',  'milestone'),
('wins_100', '100 Siege', 'Gewinne 100 Matches', 'milestone'),
-- Milestone: SL Wins
('sl_wins_10', '10 SL-Siege', 'Gewinne 10 Matches als Squad Leader', 'milestone'),
('sl_wins_50', '50 SL-Siege', 'Gewinne 50 Matches als Squad Leader', 'milestone'),
-- Special
('erster_tropfen_blut', 'Erster Tropfen Blut', 'First Blood in einem Match',           'special'),
('feldmediziner',       'Feldmediziner',       '10+ Heilungen in einem einzigen Match', 'special'),
('unverwundbar',        'Unverwundbar',        '10 Kills und 0 Tode in einem Match',    'special'),
('freundliches_feuer',  'Freundliches Feuer',  '5+ Teamkills in einem einzigen Match',  'special')
ON CONFLICT (key) DO NOTHING;

-- Season snapshot column
ALTER TABLE seasons ADD COLUMN IF NOT EXISTS snapshot JSONB;
