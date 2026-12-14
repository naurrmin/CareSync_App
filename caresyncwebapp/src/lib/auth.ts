import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

/* ------------------------------------------------------------------ */
/* Tiny auth backend for CareSync accounts.                            */
/*                                                                     */
/* - users + sessions live in JSON files under the same DATA_DIR the   */
/*   clinic state uses (writable locally and in the cloud runtime).    */
/* - passwords: scrypt with a per-user random salt (Node built-in, no  */
/*   native deps — safe to deploy anywhere).                           */
/* - sessions: 256-bit random tokens in an httpOnly cookie; the file   */
/*   stores only the SHA-256 hash of each token, so a leaked file      */
/*   cannot be replayed.                                               */
/* - rate limiting: in-memory sliding window per IP / identity.        */
/* ------------------------------------------------------------------ */

const DATA_DIR = process.env.DATA_DIR
  ? path.join(process.env.DATA_DIR, "care-sync")
  : path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const SESSIONS_FILE = path.join(DATA_DIR, "sessions.json");

export const SESSION_COOKIE = "cs_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export type User = {
  id: string;
  name: string;
  email: string; // lowercase, unique
  phone: string; // digits, unique — links bookings to the account
  dob: string;
  gender: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
};

export type PublicUser = Omit<User, "passwordSalt" | "passwordHash">;

type Session = {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
};

/* ---------------- password hashing ---------------- */

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyPassword(
  password: string,
  salt: string,
  hash: string
): boolean {
  try {
    const candidate = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, "hex");
    return (
      candidate.length === expected.length &&
      crypto.timingSafeEqual(candidate, expected)
    );
  } catch {
    return false;
  }
}

/* ---------------- validation ---------------- */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_RE = /^(?:\+971|0)?5\d{8}$/;

export function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(pw)) return "Include at least one letter.";
  if (!/\d/.test(pw)) return "Include at least one number.";
  return null;
}

/* ---------------- file persistence (serialized writes) ---------------- */

let writeQueue: Promise<unknown> = Promise.resolve();
function queued<T>(fn: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(fn, fn);
  writeQueue = run.catch(() => {});
  return run;
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await queued(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(file, JSON.stringify(data, null, 2));
  });
}

/* ---------------- users ---------------- */

function toPublic(u: User): PublicUser {
  const { passwordSalt: _s, passwordHash: _h, ...rest } = u;
  return rest;
}

async function readUsers(): Promise<User[]> {
  return readJson<User[]>(USERS_FILE, []);
}

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const users = await readUsers();
  const norm = email.trim().toLowerCase();
  return users.find((u) => u.email === norm);
}

export async function findUserByPhone(phone: string): Promise<User | undefined> {
  const users = await readUsers();
  const norm = normalizePhone(phone);
  return users.find((u) => u.phone === norm);
}

export async function findUserById(id: string): Promise<User | undefined> {
  const users = await readUsers();
  return users.find((u) => u.id === id);
}

export async function createUser(input: {
  name: string;
  email: string;
  phone: string;
  dob: string;
  gender: string;
  password: string;
}): Promise<{ user: User } | { conflict: "email" | "phone" }> {
  const users = await readUsers();
  const email = input.email.trim().toLowerCase();
  const phone = normalizePhone(input.phone);

  if (users.some((u) => u.email === email)) return { conflict: "email" };
  if (users.some((u) => u.phone === phone)) return { conflict: "phone" };

  const { salt, hash } = hashPassword(input.password);
  const now = new Date().toISOString();
  const user: User = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email,
    phone,
    dob: input.dob,
    gender: input.gender,
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: now,
    updatedAt: now,
  };
  users.push(user);
  await writeJson(USERS_FILE, users);
  return { user };
}

export async function updateUser(
  id: string,
  patch: { name?: string; phone?: string; dob?: string; gender?: string }
): Promise<User | { conflict: "phone" } | undefined> {
  const users = await readUsers();
  const u = users.find((x) => x.id === id);
  if (!u) return undefined;

  if (patch.phone !== undefined) {
    const norm = normalizePhone(patch.phone);
    if (users.some((x) => x.id !== id && x.phone === norm)) return { conflict: "phone" };
    u.phone = norm;
  }
  if (patch.name !== undefined) u.name = patch.name.trim();
  if (patch.dob !== undefined) u.dob = patch.dob;
  if (patch.gender !== undefined) u.gender = patch.gender;
  u.updatedAt = new Date().toISOString();
  await writeJson(USERS_FILE, users);
  return u;
}

export async function updateUserPassword(
  id: string,
  newPassword: string
): Promise<void> {
  const users = await readUsers();
  const u = users.find((x) => x.id === id);
  if (!u) return;
  const { salt, hash } = hashPassword(newPassword);
  u.passwordSalt = salt;
  u.passwordHash = hash;
  u.updatedAt = new Date().toISOString();
  await writeJson(USERS_FILE, users);
}

/* ---------------- sessions ---------------- */

function sha256(v: string): string {
  return crypto.createHash("sha256").update(v).digest("hex");
}

async function readSessions(): Promise<Session[]> {
  const sessions = await readJson<Session[]>(SESSIONS_FILE, []);
  const now = Date.now();
  return sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
}

async function writeSessions(sessions: Session[]): Promise<void> {
  await writeJson(SESSIONS_FILE, sessions);
}

/** Creates a session and returns the raw token (goes into the cookie). */
export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const sessions = await readSessions();
  const now = new Date();
  sessions.push({
    tokenHash: sha256(token),
    userId,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS).toISOString(),
  });
  await writeSessions(sessions);
  return token;
}

export async function findSessionUser(token: string): Promise<PublicUser | null> {
  const sessions = await readSessions();
  const hash = sha256(token);
  const s = sessions.find((x) => x.tokenHash === hash);
  if (!s) return null;
  const user = await findUserById(s.userId);
  if (!user) return null;
  return toPublic(user);
}

export async function deleteSession(token: string): Promise<void> {
  const sessions = await readSessions();
  const hash = sha256(token);
  await writeSessions(sessions.filter((x) => x.tokenHash !== hash));
}

/** Drops every session of a user except the given (current) token. */
export async function revokeOtherSessions(userId: string, keepToken: string): Promise<void> {
  const sessions = await readSessions();
  const keepHash = sha256(keepToken);
  await writeSessions(
    sessions.filter((x) => x.userId !== userId || x.tokenHash === keepHash)
  );
}

/* ---------------- request helpers ---------------- */

export function getCookie(req: Request, name: string): string | undefined {
  const raw = req.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return part.slice(idx + 1).trim();
  }
  return undefined;
}

/** The signed-in user for a request (or null). */
export async function currentUser(req: Request): Promise<PublicUser | null> {
  const token = getCookie(req, SESSION_COOKIE);
  if (!token) return null;
  return findSessionUser(token);
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return "local";
}

export function isHttps(req: Request): boolean {
  return req.headers.get("x-forwarded-proto") === "https";
}

export function sessionCookieOptions(req: Request) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
    secure: isHttps(req),
  };
}

/* ---------------- rate limiting (sliding window, in-memory) ---------------- */

type RateResult = { ok: true } | { ok: false; retryAfter: number };

const buckets = new Map<string, number[]>();

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateResult {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    const retryAfter = Math.max(1, Math.ceil((hits[0] + windowMs - now) / 1000));
    buckets.set(key, hits);
    return { ok: false, retryAfter };
  }
  hits.push(now);
  buckets.set(key, hits);
  // opportunistic cleanup so the map can never grow unbounded
  if (buckets.size > 2000) {
    buckets.forEach((v, k) => {
      if (v.every((t) => now - t > 60_000)) buckets.delete(k);
    });
  }
  return { ok: true };
}

/** Clears an identity bucket after a successful login. */
export function rateLimitReset(key: string): void {
  buckets.delete(key);
}

export const LIMITS = {
  signup: { limit: 5, windowMs: 10 * 60_000, label: "account creations" },
  login: { limit: 8, windowMs: 5 * 60_000, label: "sign-in attempts" },
  loginIdentity: { limit: 5, windowMs: 5 * 60_000, label: "sign-in attempts" },
  password: { limit: 4, windowMs: 15 * 60_000, label: "password changes" },
  profile: { limit: 12, windowMs: 60_000, label: "profile updates" },
};
