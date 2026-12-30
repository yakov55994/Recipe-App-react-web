CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  confirm_send_mailing INTEGER NOT NULL DEFAULT 0,
  google_id TEXT,
  token_version INTEGER NOT NULL DEFAULT 0
);

CREATE UNIQUE INDEX IF NOT EXISTS users_google_id ON users (google_id);

CREATE TABLE IF NOT EXISTS password_resets (
  user_id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS recipes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  ingredients TEXT NOT NULL,
  instructions TEXT NOT NULL,
  preparation_time REAL NOT NULL,
  cooking_time REAL NOT NULL,
  servings REAL NOT NULL,
  image_url TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  main_category TEXT NOT NULL CHECK (main_category IN ('Dairy', 'Fur', 'Meat')),
  sub_category TEXT NOT NULL CHECK (sub_category IN ('Dishes', 'Desserts', 'Soups')),
  favorites INTEGER NOT NULL DEFAULT 0,
  user_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id TEXT NOT NULL,
  recipe_id TEXT NOT NULL,
  PRIMARY KEY (user_id, recipe_id)
);
