-- הרצה חד-פעמית על מסד שנוצר לפני כניסה עם Google ואיפוס סיסמה
ALTER TABLE users ADD COLUMN google_id TEXT;
ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS users_google_id ON users (google_id);
CREATE TABLE IF NOT EXISTS password_resets (
  user_id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL
);
