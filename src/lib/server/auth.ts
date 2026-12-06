import "server-only";

import bcrypt from "bcryptjs";
import { createHmac } from "node:crypto";
import { isValidObjectId } from "mongoose";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSessionToken, verifySessionToken } from "@/lib/auth/token";

import { connectToDatabase } from "./db";
import { isProduction } from "./env";
import { type AdminRole, AdminModel, LoginAttemptModel } from "./models";

/** What the dashboard knows about the signed-in admin. Never the hash. */
export type AdminSession = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  lastLogin: string | null;
};

/* ------------------------------------------------------------------ */
/* Passwords                                                           */
/* ------------------------------------------------------------------ */

const BCRYPT_ROUNDS = 12;

export function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

/** Compared against when the email is unknown, so both paths take as long. */
let dummyHash: Promise<string> | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hash("not-a-real-password", BCRYPT_ROUNDS));

/* ------------------------------------------------------------------ */
/* Session                                                             */
/* ------------------------------------------------------------------ */

export async function startSession(admin: { id: string; sessionVersion: number }) {
  const token = await signSessionToken({ sub: admin.id, ver: admin.sessionVersion });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    priority: "high",
  });
}

export async function endSession() {
  (await cookies()).set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/**
 * The signed-in admin, validated against the database: the token must verify,
 * the admin must exist and be active, and the token must not predate a
 * password change. Null otherwise. Memoised per request.
 */
export const getCurrentAdmin = cache(async (): Promise<AdminSession | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // Checking the token's expiry reads the clock. With partial prefetching the
  // cookie can be known during a prefetch's prerender, where reading the time
  // is an error: this stops the prerender here, and is a no-op on requests.
  await io();
  const claims = await verifySessionToken(token);
  if (!claims || !isValidObjectId(claims.sub)) return null;

  await connectToDatabase();
  const admin = await AdminModel.findById(claims.sub).select("name email role isActive lastLogin sessionVersion").lean();
  if (!admin || !admin.isActive || admin.sessionVersion !== claims.ver) return null;

  return {
    id: String(admin._id),
    name: admin.name,
    email: admin.email,
    role: admin.role,
    lastLogin: admin.lastLogin ? admin.lastLogin.toISOString() : null,
  };
});

/** For admin pages: the admin, or a redirect to the sign-in page. */
export async function requireAdminPage(): Promise<AdminSession> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/* ------------------------------------------------------------------ */
/* Sign-in                                                             */
/* ------------------------------------------------------------------ */

export type SignInResult =
  | { ok: true; admin: AdminSession }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "locked"; retryAfterSeconds: number };

export async function signIn(email: string, password: string, ip: string): Promise<SignInResult> {
  await connectToDatabase();
  const keys = limitKeys(email, ip);

  const locked = await lockedFor(keys);
  if (locked > 0) return { ok: false, reason: "locked", retryAfterSeconds: locked };

  const admin = await AdminModel.findOne({ email: email.toLowerCase().trim() }).select("+passwordHash");
  const valid = await verifyPassword(password, admin?.passwordHash ?? (await getDummyHash()));

  if (!admin || !valid || !admin.isActive) {
    await recordFailure(keys);
    return { ok: false, reason: "invalid" };
  }

  await clearFailures(keys);
  admin.lastLogin = new Date();
  await admin.save();
  await startSession({ id: String(admin._id), sessionVersion: admin.sessionVersion });

  return {
    ok: true,
    admin: {
      id: String(admin._id),
      name: admin.name,
      email: admin.email,
      role: admin.role,
      lastLogin: admin.lastLogin.toISOString(),
    },
  };
}

/* ------------------------------------------------------------------ */
/* Rate limiting                                                       */
/* ------------------------------------------------------------------ */

/** Failures allowed per window before a lock, per key kind. */
const LIMITS = { pair: 5, ip: 20, account: 10 } as const;
const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;

type LimitKey = { key: string; max: number };

function hashKey(value: string) {
  return createHmac("sha256", process.env.JWT_SECRET ?? "faisal-portfolio").update(value).digest("hex");
}

function limitKeys(email: string, ip: string): LimitKey[] {
  const account = email.toLowerCase().trim();
  return [
    { key: hashKey(`pair:${account}:${ip}`), max: LIMITS.pair },
    { key: hashKey(`ip:${ip}`), max: LIMITS.ip },
    { key: hashKey(`account:${account}`), max: LIMITS.account },
  ];
}

/** Seconds until the longest active lock ends, or 0. */
async function lockedFor(keys: LimitKey[]) {
  const now = Date.now();
  const entries = await LoginAttemptModel.find({ key: { $in: keys.map((k) => k.key) } }).lean();
  const until = Math.max(0, ...entries.map((e) => (e.lockedUntil ? e.lockedUntil.getTime() : 0)));
  return until > now ? Math.ceil((until - now) / 1000) : 0;
}

async function recordFailure(keys: LimitKey[]) {
  const now = new Date();
  for (const { key, max } of keys) {
    const entry = await LoginAttemptModel.findOneAndUpdate(
      { key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now.getTime() + WINDOW_MS) } },
      { upsert: true, returnDocument: "after" },
    );
    if (entry.count >= max) {
      const lockedUntil = new Date(now.getTime() + LOCK_MS);
      await LoginAttemptModel.updateOne({ key }, { lockedUntil, expiresAt: lockedUntil, count: 0 });
    }
  }
}

async function clearFailures(keys: LimitKey[]) {
  // A correct password clears the per-account counters, not the per-IP one.
  await LoginAttemptModel.deleteMany({ key: { $in: [keys[0].key, keys[2].key] } });
}

/** The caller's IP as the platform reports it. */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}
