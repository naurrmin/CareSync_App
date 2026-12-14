"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import PageHero from "@/components/PageHero";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import type { MePayload } from "@/lib/profile";

/* ------------------------------------------------------------------ */
/* types                                                               */
/* ------------------------------------------------------------------ */

type Me = MePayload;

type PublicUser = MePayload["user"];
type BookingView = MePayload["bookings"][number];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:\+971|0)?5\d{8}$/;

function fmtPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 10);
  if (d.startsWith("05")) {
    return d.length > 3 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`.trim() : d;
  }
  return d;
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function pwProblem(pw: string): string | null {
  if (!pw) return "Choose a new password.";
  if (pw.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(pw)) return "Include at least one letter.";
  if (!/\d/.test(pw)) return "Include at least one number.";
  return null;
}

function prettyDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function prettyDateLong(iso: string) {
  try {
    return new Date(iso + "T00:00:00").toLocaleDateString("en", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  } catch {
    return iso;
  }
}

function memberSince(createdAt: string) {
  try {
    const days = Math.max(
      1,
      Math.round((Date.now() - new Date(createdAt).getTime()) / 86_400_000)
    );
    if (days < 31) return `member for ${days} day${days === 1 ? "" : "s"}`;
    if (days < 365) return `member for ${Math.round(days / 30)} month${Math.round(days / 30) === 1 ? "" : "s"}`;
    return `member since ${new Date(createdAt).getFullYear()}`;
  } catch {
    return "member";
  }
}

/* ------------------------------------------------------------------ */
/* the locked gate (signed-out visitors)                               */
/* ------------------------------------------------------------------ */

function Gate() {
  const rows = [
    { t: "Account details", d: "Your name, mobile, date of birth — always at hand." },
    { t: "Upcoming visits", d: "Every appointment with its reference and doctor." },
    { t: "Live check-in status", d: "See your queue token before you leave home." },
    { t: "Visit history", d: "Completed consultations, in one tidy timeline." },
    { t: "Password & security", d: "Change your password whenever you like." },
  ];

  return (
    <Reveal>
      <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        {/* left: the ask */}
        <div className="card-plum relative overflow-hidden p-8 sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-blush-300/20 blur-[80px]" />
          <span className="flex h-14 w-14 items-center justify-center rounded-arch border border-eggplant-200 bg-eggplant-100 text-eggplant-600">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </span>
          <h2 className="mt-6 font-display text-[clamp(1.6rem,2.6vw,2.1rem)] font-semibold leading-[1.12] text-eggplant-700">
            Sign up to open
            <em className="italic text-eggplant-600"> your full profile.</em>
          </h2>
          <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-eggplant-500">
            A free CareSync account keeps your details, visits and queue tokens
            together on this page. Without one, there&rsquo;s nothing personal to
            show — your data stays yours.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/login?mode=signup&next=/profile" className="btn-primary">
              Create your free account
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
            <Link href="/login?next=/profile" className="btn-ghost">
              I already have one
            </Link>
          </div>
          <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.12em] text-eggplant-400">
            Takes about a minute · no card, no spam
          </p>
        </div>

        {/* right: locked preview */}
        <div className="rounded-md border border-eggplant-200/70 bg-eggplant-50/50 p-8 sm:p-10">
          <p className="eyebrow">Inside your profile</p>
          <ul className="mt-8 space-y-6">
            {rows.map((r, i) => (
              <li key={r.t} className="flex items-start gap-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-eggplant-200 bg-white/80 text-eggplant-400">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <h3 className="flex items-center gap-2 font-display text-[1.05rem] font-semibold text-eggplant-700">
                    {r.t}
                    <span className="font-mono text-[9px] font-normal uppercase tracking-[0.14em] text-eggplant-300">
                      locked
                    </span>
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-eggplant-400">{r.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Reveal>
  );
}

/* ------------------------------------------------------------------ */
/* signed-in profile                                                   */
/* ------------------------------------------------------------------ */

function ProfileBody({ me, onUser }: { me: Me; onUser: (u: Me) => void }) {
  const { user, stats, bookings } = me;

  /* ---- account details form ---- */
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(fmtPhone(user.phone));
  const [dob, setDob] = useState(user.dob);
  const [gender, setGender] = useState(user.gender);
  const [detailErrs, setDetailErrs] = useState<Record<string, string>>({});
  const [detailMsg, setDetailMsg] = useState<string | null>(null);
  const [detailErr, setDetailErr] = useState<string | null>(null);
  const [savingDetails, setSavingDetails] = useState(false);

  /* ---- password form ---- */
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [newPw2, setNewPw2] = useState("");
  const [pwErrs, setPwErrs] = useState<Record<string, string>>({});
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  async function saveDetails(e: React.FormEvent) {
    e.preventDefault();
    setDetailMsg(null);
    setDetailErr(null);
    const errs: Record<string, string> = {};
    if (name.trim().length < 3) errs.name = "Please enter your full name.";
    if (!PHONE_RE.test(phone.replace(/\D/g, ""))) errs.phone = "Enter a valid UAE mobile (05x xxx xxxx).";
    setDetailErrs(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingDetails(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.replace(/\D/g, ""),
          dob,
          gender,
        }),
      });
      const data = await res.json().catch(() => ({ ok: false, error: "Something went wrong." }));
      if (res.ok && data.ok) {
        onUser(data as Me);
        setDetailMsg("Saved — your details are up to date.");
        window.dispatchEvent(new Event("caresync:auth"));
      } else if (res.status === 429) {
        setDetailErr(data.error ?? "Too many updates — wait a moment and retry.");
      } else if (data.fields) {
        setDetailErrs(data.fields);
        setDetailErr(data.error ?? "Please fix the highlighted fields.");
      } else {
        setDetailErr(data.error ?? "Could not save — please try again.");
      }
    } catch {
      setDetailErr("We couldn't reach the clinic server. Try again in a moment.");
    } finally {
      setSavingDetails(false);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    const errs: Record<string, string> = {};
    if (!currentPw) errs.currentPw = "Enter your current password.";
    const p = pwProblem(newPw);
    if (p) errs.newPw = p;
    if (newPw !== newPw2) errs.newPw2 = "Passwords don't match.";
    setPwErrs(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingPw(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      const data = await res.json().catch(() => ({ ok: false, error: "Something went wrong." }));
      if (res.ok && data.ok) {
        setPwMsg("Password changed. Other devices were signed out.");
        setCurrentPw("");
        setNewPw("");
        setNewPw2("");
      } else if (res.status === 429) {
        setPwErr(data.error ?? "Too many attempts — wait a moment and retry.");
      } else if (data.fields) {
        setPwErrs(data.fields);
        setPwErr(data.error ?? "Please fix the highlighted fields.");
      } else {
        setPwErr(data.error ?? "Could not change the password — please try again.");
      }
    } catch {
      setPwErr("We couldn't reach the clinic server. Try again in a moment.");
    } finally {
      setSavingPw(false);
    }
  }

  const statusChip = (s: string) =>
    s === "checked-in" ? "In the queue now" : s === "completed" ? "Completed" : "Upcoming";

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* ---- header card ---- */}
      <div className="card-plum relative overflow-hidden p-8 sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blush-300/20 blur-[90px]" />
        <div className="relative flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-6">
            <span className="flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-arch border border-eggplant-200 bg-eggplant-100 font-display text-[1.8rem] font-semibold text-eggplant-700">
              {initials(user.name)}
            </span>
            <div>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-eggplant-400">
                {memberSince(user.createdAt)} · {prettyDate(user.createdAt)}
              </p>
              <h2 className="mt-1.5 font-display text-[clamp(1.7rem,3vw,2.3rem)] font-semibold leading-tight text-eggplant-700">
                {user.name}
              </h2>
              <p className="mt-1.5 text-[14px] text-eggplant-500">
                {user.email} · {fmtPhone(user.phone)}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link href="/book" className="btn-primary !px-6 !py-3 text-[12px]">
              Book a visit
            </Link>
            <SignOutButton />
          </div>
        </div>

        {/* stats */}
        <div className="relative mt-9 grid grid-cols-2 gap-3 border-t border-eggplant-200/70 pt-7 sm:grid-cols-4">
          {[
            { v: stats.totalVisits, l: "visits on record" },
            { v: stats.upcoming, l: "upcoming" },
            { v: stats.checkedIn, l: "in queue now" },
            { v: stats.completed, l: "completed" },
          ].map((s) => (
            <div key={s.l}>
              <p className="font-display text-[2rem] font-light leading-none text-eggplant-700">{s.v}</p>
              <p className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-eggplant-400">{s.l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ---- details + security ---- */}
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="card-plum p-8 sm:p-10">
          <p className="eyebrow">Account details</p>
          <h3 className="mt-4 font-display text-[1.35rem] font-semibold text-eggplant-700">
            The details every desk will see
          </h3>
          <form onSubmit={saveDetails} noValidate className="mt-7 space-y-6">
            <div>
              <label htmlFor="p-name" className="field-label">Full name</label>
              <input
                id="p-name"
                type="text"
                autoComplete="name"
                className={`field-input ${detailErrs.name ? "field-input-error" : ""}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {detailErrs.name && <p className="mt-2 text-[12px] font-semibold text-blush-600">{detailErrs.name}</p>}
            </div>
            <div>
              <label htmlFor="p-phone" className="field-label">UAE mobile</label>
              <input
                id="p-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                className={`field-input ${detailErrs.phone ? "field-input-error" : ""}`}
                value={phone}
                onChange={(e) => setPhone(fmtPhone(e.target.value))}
              />
              {detailErrs.phone && <p className="mt-2 text-[12px] font-semibold text-blush-600">{detailErrs.phone}</p>}
              <p className="mt-2 text-[12px] text-eggplant-400">
                Bookings and queue tokens link to this number.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-5">
              <div>
                <label htmlFor="p-dob" className="field-label">Date of birth</label>
                <input id="p-dob" type="date" className="field-input" value={dob} onChange={(e) => setDob(e.target.value)} />
              </div>
              <div>
                <label htmlFor="p-gender" className="field-label">Gender</label>
                <select id="p-gender" className="field-input cursor-pointer" value={gender} onChange={(e) => setGender(e.target.value)}>
                  <option value="">Select…</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                </select>
              </div>
            </div>

            <AnimatePresence>
              {(detailMsg || detailErr) && (
                <motion.p
                  key={detailMsg ?? detailErr}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`text-[13px] font-semibold ${detailMsg ? "text-eggplant-600" : "text-blush-600"}`}
                  role="status"
                >
                  {detailMsg ?? detailErr}
                </motion.p>
              )}
            </AnimatePresence>

            <button type="submit" disabled={savingDetails} className="btn-primary w-full disabled:opacity-60">
              {savingDetails ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-beige-50/40 border-t-beige-50" />
                  Saving…
                </>
              ) : (
                "Save changes"
              )}
            </button>
          </form>
        </div>

        <div className="card-plum p-8 sm:p-10">
          <p className="eyebrow">Security</p>
          <h3 className="mt-4 font-display text-[1.35rem] font-semibold text-eggplant-700">
            Change your password
          </h3>
          <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-eggplant-500">
            After a change you stay signed in here, while every other device is
            signed out for safety.
          </p>
          <form onSubmit={savePassword} noValidate className="mt-7 space-y-6">
            <div>
              <label htmlFor="p-cpw" className="field-label">Current password</label>
              <input
                id="p-cpw"
                type="password"
                autoComplete="current-password"
                className={`field-input ${pwErrs.currentPw ? "field-input-error" : ""}`}
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
              />
              {pwErrs.currentPw && <p className="mt-2 text-[12px] font-semibold text-blush-600">{pwErrs.currentPw}</p>}
            </div>
            <div>
              <label htmlFor="p-npw" className="field-label">New password</label>
              <input
                id="p-npw"
                type="password"
                autoComplete="new-password"
                className={`field-input ${pwErrs.newPw ? "field-input-error" : ""}`}
                placeholder="At least 8 characters, with a number"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
              />
              {pwErrs.newPw && <p className="mt-2 text-[12px] font-semibold text-blush-600">{pwErrs.newPw}</p>}
            </div>
            <div>
              <label htmlFor="p-npw2" className="field-label">Confirm new password</label>
              <input
                id="p-npw2"
                type="password"
                autoComplete="new-password"
                className={`field-input ${pwErrs.newPw2 ? "field-input-error" : ""}`}
                value={newPw2}
                onChange={(e) => setNewPw2(e.target.value)}
              />
              {pwErrs.newPw2 && <p className="mt-2 text-[12px] font-semibold text-blush-600">{pwErrs.newPw2}</p>}
            </div>

            <AnimatePresence>
              {(pwMsg || pwErr) && (
                <motion.p
                  key={pwMsg ?? pwErr}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`text-[13px] font-semibold ${pwMsg ? "text-eggplant-600" : "text-blush-600"}`}
                  role="status"
                >
                  {pwMsg ?? pwErr}
                </motion.p>
              )}
            </AnimatePresence>

            <button type="submit" disabled={savingPw} className="btn-ghost w-full disabled:opacity-60">
              {savingPw ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-eggplant-600/30 border-t-eggplant-600" />
                  Updating…
                </>
              ) : (
                "Change password"
              )}
            </button>
          </form>
        </div>
      </div>

      {/* ---- journey ---- */}
      <div className="mt-8 card-plum p-8 sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Your journey</p>
            <h3 className="mt-4 font-display text-[1.35rem] font-semibold text-eggplant-700">
              Visits linked to {fmtPhone(user.phone)}
            </h3>
          </div>
          <Link href="/book" className="link-arrow">
            Book another visit
            <span className="arrow">↗</span>
          </Link>
        </div>

        {bookings.length === 0 ? (
          <div className="mt-8 flex flex-col items-center rounded-sm border border-dashed border-eggplant-200 bg-eggplant-50/40 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-arch border border-eggplant-200 bg-white/80 text-eggplant-400">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
            </span>
            <p className="mt-4 font-display text-[1.15rem] font-semibold text-eggplant-700">No visits yet</p>
            <p className="mt-1.5 max-w-xs text-[13.5px] leading-relaxed text-eggplant-400">
              Book with the mobile above and the appointment will appear right here —
              status and all.
            </p>
            <Link href="/book" className="btn-primary mt-6 !px-6 !py-3 text-[12px]">
              Book your first visit
            </Link>
          </div>
        ) : (
          <ul className="mt-8 space-y-4">
            {bookings.map((b) => (
              <li
                key={b.ref}
                className="flex flex-col gap-4 rounded-sm border border-eggplant-200/70 bg-white/70 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-eggplant-400">
                      ref {b.ref}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] ${
                        b.status === "checked-in"
                          ? "bg-eggplant-950 text-beige-100"
                          : b.status === "completed"
                          ? "bg-eggplant-100 text-eggplant-500"
                          : "bg-blush-100 text-blush-600"
                      }`}
                    >
                      {b.status === "checked-in" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blush-300" />}
                      {statusChip(b.status)}
                    </span>
                    {b.queueNo && (
                      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-eggplant-500">
                        token T-{String(b.queueNo).padStart(3, "0")}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 font-display text-[1.1rem] font-semibold text-eggplant-700">
                    {b.doctorName}
                  </p>
                  <p className="mt-1 text-[13px] text-eggplant-500">
                    {prettyDateLong(b.date)} · {b.time}
                    {b.reason ? ` · ${b.reason}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2.5">
                  {b.status === "booked" && (
                    <Link href="/checkin" className="btn-ghost !px-5 !py-2.5 text-[11px]">
                      Check in
                    </Link>
                  )}
                  {b.status === "checked-in" && (
                    <Link href="/queue" className="btn-primary !px-5 !py-2.5 text-[11px]">
                      Live queue
                    </Link>
                  )}
                  {b.status === "completed" && (
                    <Link href="/pharmacy" className="btn-ghost !px-5 !py-2.5 text-[11px]">
                      Pharmacy
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* sign-out (shared)                                                   */
/* ------------------------------------------------------------------ */

function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState(false);

  async function out() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    window.dispatchEvent(new Event("caresync:auth"));
    setGone(true);
    setBusy(false);
  }

  return (
    <button
      onClick={out}
      disabled={busy}
      className="btn-ghost !px-6 !py-3 text-[12px] disabled:opacity-60"
      type="button"
    >
      {busy ? "Signing out…" : gone ? "Signed out" : "Sign out"}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* page shell (client) — the server already decided which state to show */
/* ------------------------------------------------------------------ */

export default function ProfileClient({ initialMe }: { initialMe: Me | null }) {
  const [state, setState] = useState<"loading" | "out" | "in">(
    initialMe ? "in" : "out"
  );
  const [me, setMe] = useState<Me | null>(initialMe);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.user) {
          setMe(data as Me);
          setState("in");
          return;
        }
      } else if (res.status === 401) {
        setMe(null);
        setState("out");
      }
    } catch {
      /* offline — keep what the server rendered */
    }
  }, []);

  useEffect(() => {
    load();
    const onAuth = () => load();
    window.addEventListener("caresync:auth", onAuth);
    return () => window.removeEventListener("caresync:auth", onAuth);
  }, [load]);

  return (
    <>
      <PageHero
        eyebrow={state === "in" ? "My profile" : "Patient profile"}
        title={state === "in" ? "Your patient" : "Your patient profile,"}
        accent={state === "in" ? "profile." : "kept in one place."}
      >
        <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-eggplant-500">
          {state === "in"
            ? "Details, visits and queue tokens — everything the clinic knows about you, updated as it happens."
            : "Your account keeps bookings, tokens and details together — private to you, password-protected."}
        </p>
      </PageHero>

      <section className="relative px-5 pb-24 sm:px-8">
        <div className="mx-auto max-w-7xl">
          {state === "in" && me ? (
            <ProfileBody
              me={me}
              onUser={(m) => {
                setMe(m);
              }}
            />
          ) : state === "loading" ? (
            <div className="flex h-[380px] items-center justify-center">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-eggplant-400">
                Opening your profile…
              </p>
            </div>
          ) : (
            <Gate />
          )}
        </div>
      </section>

      <Footer />
    </>
  );
}
