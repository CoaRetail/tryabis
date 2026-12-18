CREATE TABLE IF NOT EXISTS map_entries (
  receipt TEXT PRIMARY KEY NOT NULL,
  country TEXT NOT NULL CHECK (char_length(country) = 2)
);

CREATE INDEX IF NOT EXISTS by_country ON map_entries (country);

CREATE TABLE IF NOT EXISTS map_totals (
  country TEXT PRIMARY KEY NOT NULL,
  n INTEGER NOT NULL CHECK (n >= 1)
);
