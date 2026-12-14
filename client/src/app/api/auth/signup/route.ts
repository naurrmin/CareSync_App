import { NextResponse } from "next/server";
import {
  createUser,
  createSession,
  sessionCookieOptions,
  rateLimit,
  clientIp,
  SESSION_COOKIE,
  EMAIL_RE,
  PHONE_RE,
  normalizePhone,
  passwordProblem,
} from "@/lib/auth";

export const runtime = "nodejs";

function bad(msg: string, fields?: Record<string, string>) {
  return NextResponse.json({ ok: false, error: msg, fields }, { status: 400 });
}

function tooMany(action: string, retryAfter: number) {
  return NextResponse.json(
    {
      ok: false,
      error: `Too many ${action} from this device. Please wait ${retryAfter}s and try again.`,
      retryAfter,
    },
    { status: 429, headers: { "Retry-After": String(retryAfter) } }
  );
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  const rl = rateLimit(`signup:${ip}`, 5, 10 * 60_000);
  if (!rl.ok) return tooMany("new accounts", rl.retryAfter);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return bad("Invalid request body");
  }

  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const phoneRaw = String(body.phone ?? "").replace(/[\s()-]/g, "");
  const dob = String(body.dob ?? "").trim();
  const gender = String(body.gender ?? "").trim();
  const password = String(body.password ?? "");

  const fields: Record<string, string> = {};
  if (name.length < 3) fields.name = "Please enter your full name.";
  if (!EMAIL_RE.test(email)) fields.email = "Enter a valid email address.";
  if (!PHONE_RE.test(normalizePhone(phoneRaw)))
    fields.phone = "Enter a valid UAE mobile (05x xxx xxxx).";
  const pwProblem = passwordProblem(password);
  if (pwProblem) fields.password = pwProblem;
  if (Object.keys(fields).length > 0) {
    return bad("Please fix the highlighted fields.", fields);
  }

  const created = await createUser({
    name,
    email,
    phone: phoneRaw,
    dob,
    gender,
    password,
  });

  if ("conflict" in created) {
    const field = created.conflict;
    return NextResponse.json(
      {
        ok: false,
        error:
          field === "email"
            ? "An account with this email already exists — try signing in instead."
            : "An account with this mobile number already exists — try signing in instead.",
        fields: { [field]: "Already registered." },
      },
      { status: 409 }
    );
  }

  // auto sign-in after signup
  const token = await createSession(created.user.id);
  const { passwordSalt: _s, passwordHash: _h, ...publicUser } = created.user;

  const res = NextResponse.json({ ok: true, user: publicUser }, { status: 201 });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(req));
  return res;
}
