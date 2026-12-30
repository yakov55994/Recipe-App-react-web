const encoder = new TextEncoder();
const ITERATIONS = 100000;
const TOKEN_SECONDS = 12 * 60 * 60;

const toBase64Url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

export const fromBase64Url = (text) =>
  Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) =>
    c.charCodeAt(0)
  );

export const decodeJwtPart = (part) => JSON.parse(new TextDecoder().decode(fromBase64Url(part)));

// לקישור לאיפוס סיסמה. במסד נשמר רק הגיבוב, כך שהמסד לבדו לא מספיק כדי להיכנס
export const newResetToken = () => toBase64Url(crypto.getRandomValues(new Uint8Array(32)));

export const hashResetToken = async (token) =>
  toBase64Url(await crypto.subtle.digest("SHA-256", encoder.encode(token)));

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

export const verifyPassword = async (password, stored) => {
  // למי שנרשם עם Google אין סיסמה
  if (!stored) return false;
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
    { _id: user.id, v: user.token_version ?? 0, iat: now, exp: now + TOKEN_SECONDS },
  ]
    .map((part) => toBase64Url(encoder.encode(JSON.stringify(part))))
    .join(".");
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(body));
  return `${body}.${toBase64Url(signature)}`;
};

// מחזיר את פרטי הכניסה, או null אם אין כניסה בתוקף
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
    const claims = decodeJwtPart(payload);
    return claims.exp > Date.now() / 1000 ? claims : null;
  } catch {
    return null;
  }
};
