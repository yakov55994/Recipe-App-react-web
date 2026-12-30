import { GOOGLE_CLIENT_ID } from "../../src/lib/google.js";
import { decodeJwtPart, fromBase64Url } from "./auth.js";

const KEYS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

// מחזיר את פרטי המשתמש מ-Google, או null אם האישור לא תקין
export const readGoogleCredential = async (credential) => {
  if (!GOOGLE_CLIENT_ID) return null;
  const [header, payload, signature] = String(credential ?? "").split(".");
  if (!signature) return null;

  const response = await fetch(KEYS_URL, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!response.ok) throw new Error(`Google keys: ${response.status}`);
  const { keys } = await response.json();

  try {
    const { alg, kid } = decodeJwtPart(header);
    const jwk = keys.find((key) => key.kid === kid);
    if (alg !== "RS256" || !jwk) return null;
    const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const key = await crypto.subtle.importKey("jwk", jwk, algorithm, false, ["verify"]);
    const signed = new TextEncoder().encode(`${header}.${payload}`);
    if (!(await crypto.subtle.verify(algorithm, key, fromBase64Url(signature), signed))) return null;

    const claims = decodeJwtPart(payload);
    const valid =
      claims.aud === GOOGLE_CLIENT_ID &&
      ISSUERS.includes(claims.iss) &&
      claims.exp > Date.now() / 1000 &&
      claims.email_verified === true &&
      claims.sub &&
      claims.email;
    return valid ? claims : null;
  } catch {
    return null;
  }
};

// רק בכתובות האלה Google ערבה לכך שהמייל שייך היום למי שנכנס
export const ownsEmail = ({ email, hd }) => Boolean(hd) || email.toLowerCase().endsWith("@gmail.com");
