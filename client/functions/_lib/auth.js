import bcrypt from "bcryptjs";

const encoder = new TextEncoder();
const ITERATIONS = 100000;
const TOKEN_SECONDS = 12 * 60 * 60;

const toBase64Url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const fromBase64Url = (text) =>
  Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) =>
    c.charCodeAt(0)
  );

const derive = async (password, salt, iterations) => {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt, iterations },
      key,
      256
    )
  );
};

export const hashPassword = async (password) => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${toBase64Url(salt)}$${toBase64Url(hash)}`;
};

// משתמשים שהועברו מ-MongoDB שמורים עם bcrypt
export const isLegacyHash = (stored) => stored.startsWith("$2");

export const verifyPassword = async (password, stored) => {
  if (isLegacyHash(stored)) return bcrypt.compare(password, stored);
  const [, iterations, salt, hash] = stored.split("$");
  const expected = fromBase64Url(hash);
  const actual = await derive(password, fromBase64Url(salt), Number(iterations));
  let difference = actual.length ^ expected.length;
  for (let i = 0; i < actual.length; i += 1) difference |= actual[i] ^ expected[i];
  return difference === 0;
};

const hmacKey = (secret) => {
  if (!secret) throw new Error("JWT_SECRET is not configured");
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
};

export const createToken = async (user, secret) => {
  const now = Math.floor(Date.now() / 1000);
  const body = [
    { alg: "HS256", typ: "JWT" },
    { _id: user.id, iat: now, exp: now + TOKEN_SECONDS },
  ]
    .map((part) => toBase64Url(encoder.encode(JSON.stringify(part))))
    .join(".");
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(body));
  return `${body}.${toBase64Url(signature)}`;
};

// מחזיר את מזהה המשתמש, או null אם אין כניסה בתוקף
export const readToken = async (request, secret) => {
  const [header, payload, signature] = (request.headers.get("Authorization") ?? "")
    .replace(/^Bearer /, "")
    .split(".");
  if (!signature) return null;
  const key = await hmacKey(secret);
  try {
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64Url(signature),
      encoder.encode(`${header}.${payload}`)
    );
    if (!valid) return null;
    const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(payload)));
    return claims.exp > Date.now() / 1000 ? claims._id : null;
  } catch {
    return null;
  }
};
