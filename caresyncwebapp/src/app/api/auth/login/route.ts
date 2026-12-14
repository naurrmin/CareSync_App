import { NextResponse } from "next/server";
import {
  findUserByEmail,
  findUserByPhone,
  verifyPassword,
  createSession,
  deleteSession,
  sessionCookieOptions,
  rateLimit,
  rateLimitReset,
  clientIp,
  getCookie,
  SESSION_COOKIE,
  normalizePhone,
} from "@/lib/auth";

export const runtime = "nodejs";

function unauthorized() {
  // generic message on purpose — never reveal which part was wrong
  return NextResponse.json(
    { ok: false, error: "Email/mobile or password is incorrect." },
    { status: 401 }
  );
}

function tooMany(retryAfter: number) {
  return NextResponse.json(
    {
      ok: false,
      error: `Too many sign-in attempts. For your safety, please wait ${retryAfter}s before trying again.`,
      retryAfter,
    },
    { status: 429, headers: { "Retry-After": String(retryAfter) } }
  );
}

export async function POST(req: Request) {
  const ip = clientIp(req);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body" },
      { status: 400 }
    );
  }

  const identifier = String(body.identifier ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (!identifier || !password) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please fill in both fields.",
        fields: {
          ...(identifier ? {} : { identifier: "Required." }),
          ...(password ? {} : { password: "Required." }),
        },
      },
      { status: 400 }
    );
  }

  // double limit: per device AND per account (slows credential stuffing)
  const rlIp = rateLimit(`login:${ip}`, 8, 5 * 60_000);
  if (!rlIp.ok) return tooMany(rlIp.retryAfter);
  const idKey = `loginid:${normalizePhone(identifier) || identifier}`;
  const rlId = rateLimit(idKey, 5, 5 * 60_000);
  if (!rlId.ok) return tooMany(rlId.retryAfter);

  const isEmail = identifier.includes("@");
  const user = isEmail
    ? await findUserByEmail(identifier)
    : await findUserByPhone(identifier);

  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    return unauthorized();
  }

  // signing out any session carried on this request, then issuing a fresh one
  const oldToken = getCookie(req, SESSION_COOKIE);
  if (oldToken) await deleteSession(oldToken);

  const token = await createSession(user.id);
  rateLimitReset(idKey); // successful login forgives the identity counter

  const { passwordSalt: _s, passwordHash: _h, ...publicUser } = user;
  const res = NextResponse.json({ ok: true, user: publicUser });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(req));
  return res;
}
