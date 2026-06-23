CREATE TABLE IF NOT EXISTS players (
  id SERIAL PRIMARY KEY,
  discord_id VARCHAR(20) UNIQUE NOT NULL,
  username VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS caught_cards (
  id SERIAL PRIMARY KEY,
  player_id INTEGER REFERENCES players(id) ON DELETE CASCADE,
  card_id INTEGER NOT NULL,
  card_name VARCHAR(200) NOT NULL,
  card_type VARCHAR(100),
  is_holo BOOLEAN DEFAULT FALSE,
  image_url TEXT,
  caught_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS active_spawn (
  id SERIAL PRIMARY KEY,
  card_id INTEGER NOT NULL,
  card_name VARCHAR(200) NOT NULL,
  card_type VARCHAR(100),
  card_attribute VARCHAR(20),
  is_holo BOOLEAN DEFAULT FALSE,
  is_god BOOLEAN DEFAULT FALSE,
  image_url TEXT,
  channel_id VARCHAR(20) NOT NULL,
  message_id VARCHAR(20),
  spawned_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE players ADD COLUMN IF NOT EXISTS favorite_caught_id INTEGER REFERENCES caught_cards(id) ON DELETE SET NULL;
