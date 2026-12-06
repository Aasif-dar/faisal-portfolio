import { jwtVerify, SignJWT } from "jose";

/**
 * Admin session tokens: an HS256 JWT in an HTTP-only cookie.
 *
 * This module has no database or Next.js dependencies so the proxy can use it
 * for its optimistic check. Every page and API route still validates the
 * session against the database (see src/lib/server/auth.ts).
 */

export const SESSION_COOKIE = "faisal_admin_session";
/** Sessions last 12 hours, then the admin signs in again. */
export const SESSION_TTL_SECONDS = 12 * 60 * 60;

const ISSUER = "faisal-portfolio";
const AUDIENCE = "faisal-portfolio-admin";

export type SessionClaims = {
  /** Admin id. */
  sub: string;
  /** Admin.sessionVersion when the token was issued. */
  ver: number;
};

function secretKey(): Uint8Array | null {
  const secret = process.env.JWT_SECRET?.trim();
  return secret && secret.length >= 32 ? new TextEncoder().encode(secret) : null;
}

export async function signSessionToken(claims: SessionClaims): Promise<string> {
  const key = secretKey();
  if (!key) throw new Error("JWT_SECRET must be set to a random string of at least 32 characters.");
  return new SignJWT({ ver: claims.ver })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(claims.sub)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key);
}

/** The token's claims, or null if it is missing, tampered with or expired. */
export async function verifySessionToken(token: string | undefined | null): Promise<SessionClaims | null> {
  const key = secretKey();
  if (!token || !key) return null;
  try {
    const { payload } = await jwtVerify(token, key, { issuer: ISSUER, audience: AUDIENCE, algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.ver !== "number") return null;
    return { sub: payload.sub, ver: payload.ver };
  } catch {
    return null;
  }
}
