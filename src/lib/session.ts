// Edge-safe session helpers (used by middleware and server code).
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "lt_session";
export const SESSION_DAYS = 30;
/** Without "Remember me": the cookie dies with the browser, and the token itself expires after this. */
export const SHORT_SESSION_HOURS = 12;

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET is missing or too short. Set a long random string in .env.local");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(email: string, remember = true) {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(email)
    .setIssuedAt()
    .setExpirationTime(remember ? `${SESSION_DAYS}d` : `${SHORT_SESSION_HOURS}h`)
    .sign(secretKey());
}

export async function verifySessionToken(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return payload.role === "admin" ? { email: String(payload.sub ?? "") } : null;
  } catch {
    return null;
  }
}
