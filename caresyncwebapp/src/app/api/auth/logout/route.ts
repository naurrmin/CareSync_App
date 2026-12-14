import { NextResponse } from "next/server";
import { deleteSession, getCookie, SESSION_COOKIE } from "@/lib/auth";

export const runtime = "nodejs";

async function signOut(req: Request) {
  const token = getCookie(req, SESSION_COOKIE);
  if (token) {
    await deleteSession(token); // must complete before we confirm sign-out
  }
}

export async function POST(req: Request) {
  await signOut(req);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export async function GET(req: Request) {
  // convenience for link-based sign-out: clear, then head home
  await signOut(req);
  const res = NextResponse.redirect(
    new URL("/", "http://" + (req.headers.get("host") ?? "localhost:3000")),
    303
  );
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
