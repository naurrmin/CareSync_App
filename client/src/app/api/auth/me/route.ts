import { NextResponse } from "next/server";
import {
  currentUser,
  updateUser,
  rateLimit,
  clientIp,
  PHONE_RE,
  normalizePhone,
} from "@/lib/auth";
import { getMePayload } from "@/lib/profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await currentUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }
  const payload = await getMePayload(user.id);
  if (!payload) {
    return NextResponse.json({ ok: false, error: "Account not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, ...payload });
}

export async function PATCH(req: Request) {
  const ip = clientIp(req);
  const rl = rateLimit(`profile:${ip}`, 12, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many updates. Please wait ${rl.retryAfter}s and try again.`,
        retryAfter: rl.retryAfter,
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }

  const user = await currentUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim();
  const phoneRaw = String(body.phone ?? "").replace(/[\s()-]/g, "");
  const dob = String(body.dob ?? "").trim();
  const gender = String(body.gender ?? "").trim();

  const fields: Record<string, string> = {};
  if (name.length < 3) fields.name = "Please enter your full name.";
  if (!PHONE_RE.test(normalizePhone(phoneRaw)))
    fields.phone = "Enter a valid UAE mobile (05x xxx xxxx).";
  if (Object.keys(fields).length > 0) {
    return NextResponse.json(
      { ok: false, error: "Please fix the highlighted fields.", fields },
      { status: 400 }
    );
  }

  const result = await updateUser(user.id, { name, phone: phoneRaw, dob, gender });
  if (!result) {
    return NextResponse.json({ ok: false, error: "Account not found." }, { status: 404 });
  }
  if ("conflict" in result) {
    return NextResponse.json(
      {
        ok: false,
        error: "Another account already uses this mobile number.",
        fields: { phone: "Already registered." },
      },
      { status: 409 }
    );
  }

  const payload = await getMePayload(result.id);
  return NextResponse.json({ ok: true, ...payload });
}
