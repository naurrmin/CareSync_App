import { NextResponse } from "next/server";
import {
  currentUser,
  findUserById,
  verifyPassword,
  updateUserPassword,
  revokeOtherSessions,
  rateLimit,
  clientIp,
  passwordProblem,
  getCookie,
  SESSION_COOKIE,
} from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const ip = clientIp(req);
  const rl = rateLimit(`pwchange:${ip}`, 4, 15 * 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many password changes. Please wait ${rl.retryAfter}s and try again.`,
        retryAfter: rl.retryAfter,
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }

  const sessionUser = await currentUser(req);
  if (!sessionUser) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body" }, { status: 400 });
  }

  const currentPassword = String(body.currentPassword ?? "");
  const newPassword = String(body.newPassword ?? "");

  const fields: Record<string, string> = {};
  if (!currentPassword) fields.currentPassword = "Enter your current password.";
  const problem = passwordProblem(newPassword);
  if (problem) fields.newPassword = problem;
  if (newPassword && currentPassword === newPassword)
    fields.newPassword = "Pick a password you haven't used on this account.";
  if (Object.keys(fields).length > 0) {
    return NextResponse.json(
      { ok: false, error: "Please fix the highlighted fields.", fields },
      { status: 400 }
    );
  }

  const user = await findUserById(sessionUser.id);
  if (!user || !verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Your current password is incorrect.",
        fields: { currentPassword: "Incorrect password." },
      },
      { status: 401 }
    );
  }

  await updateUserPassword(user.id, newPassword);

  // stay signed in on this device, sign out everywhere else
  const token = getCookie(req, SESSION_COOKIE);
  if (token) await revokeOtherSessions(user.id, token);

  return NextResponse.json({ ok: true });
}
