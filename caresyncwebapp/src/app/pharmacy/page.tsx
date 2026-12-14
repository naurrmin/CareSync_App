"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import PageHero from "@/components/PageHero";
import Reveal from "@/components/Reveal";
import Footer from "@/components/Footer";
import { DEMO_INSURER, PHARMACY } from "@/lib/data";

/* ------------------------------------------------------------------ */
/* types                                                               */
/* ------------------------------------------------------------------ */

type Med = {
  name: string;
  dose: string;
  form: string;
  for?: string;
  status: string;
  via: string;
};

type RxRow = {
  id: string;
  medication: string;
  dose: string;
  requestedAt: string;
};

type Profile = {
  patient: { name: string; phone: string; ref: string; member: string };
  regulars: Med[];
  news: RxRow[];
  pickup: { counter: string; location: string; hours: string; approvalMinutes: number };
};

type Rx = {
  id: string;
  medication: string;
  dose: string;
  form: string;
  via: string;
  etaMinutes: number;
  counter: string;
  location: string;
};

/* Manual instructions — short, point-based */
const HERO_POINTS = [
  "On regular medication? Pre-approved via CareShield and prepared in advance.",
  "New prescription from your doctor? Sent automatically — about 10 minutes.",
  "Collect at the pharmacy counter right after your consultation.",
];

const COLLECT_STEPS = [
  { t: "Finish your consultation", d: "Your file updates the moment it ends." },
  { t: "Walk to the pharmacy", d: "Ground Floor, East Wing — no extra approval stop." },
  { t: "Show your token & collect", d: "Regular meds are already prepared." },
];

const AUTO_POINTS = [
  "It's sent to CareShield automatically — no forms, no phone calls.",
  "Authorization takes about 10 minutes.",
  "The pharmacy prepares it once approved — you get a ready notification.",
];

const HOWTO = [
  "Enter the phone number you booked with.",
  "See your regular medications — prepared in advance.",
  "Send a new prescription — watch the ~10 minute approval.",
  "Collect at the counter after your consultation.",
];

const RX_STAGES = [
  { t: "Sent to CareShield", d: "Automatic — the moment your doctor signs it." },
  { t: "Authorization in progress", d: "About 10 minutes with our own dummy insurer." },
  { t: "Approved — pharmacy preparing", d: "You'll get a ready notification here." },
];

/* pill icon */
function PillIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <g transform="rotate(45 12 12)">
        <rect x="9" y="4" width="6" height="16" rx="3" />
        <path d="M12 4v4" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* page                                                                */
/* ------------------------------------------------------------------ */

export default function PharmacyPage() {
  const [lookup, setLookup] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [key, setKey] = useState(""); // effective lookup used for the loaded profile

  const [profile, setProfile] = useState<Profile | null>(null);
  const [rx, setRx] = useState<Rx | null>(null);

  const [phase, setPhase] = useState<"form" | "profile" | "rx" | "done">("form");
  const [stage, setStage] = useState(0);
  const [cd, setCd] = useState(600); // model seconds of the ~10 min approval

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const cdTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      if (cdTimer.current) clearInterval(cdTimer.current);
    },
    []
  );

  /* ---------------- GET: check my meds ---------------- */
  async function checkMeds(useDemo = false) {
    const q = useDemo ? "demo" : lookup.trim();
    if (!q) {
      setError("Enter the phone number you booked with — or your booking reference.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/pharmacy?lookup=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setProfile(null);
        setKey("");
        setError(data.error ?? "No pharmacy profile found — book a visit first, or open the demo record.");
        return;
      }
      setProfile(data.profile);
      setKey(q);
      setPhase("profile");
    } catch {
      setError("Network hiccup — please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  /* ---------------- POST: new prescription ---------------- */
  async function sendNewRx() {
    if (!key) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/pharmacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lookup: key }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Couldn't send the prescription — try again.");
        return;
      }
      setRx(data.rx);
      setPhase("rx");
      setStage(0);
      // compressed walk: sent -> authorizing (with 10:00 countdown) -> approved
      timers.current.push(setTimeout(() => setStage(1), 1600));
      timers.current.push(setTimeout(() => setStage(2), 9200));
      timers.current.push(setTimeout(() => setPhase("done"), 10400));

      // ~10 minutes compressed into 9 seconds of demo time
      setCd(600);
      const t0 = Date.now();
      if (cdTimer.current) clearInterval(cdTimer.current);
      cdTimer.current = setInterval(() => {
        const elapsed = (Date.now() - t0) / 1000;
        const rem = Math.max(0, 600 - (elapsed / 9) * 600);
        setCd(rem);
        if (rem <= 0 && cdTimer.current) clearInterval(cdTimer.current);
      }, 100);
    } catch {
      setError("Network hiccup — please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (cdTimer.current) clearInterval(cdTimer.current);
    setLookup("");
    setError("");
    setProfile(null);
    setRx(null);
    setKey("");
    setStage(0);
    setCd(600);
    setPhase("form");
  }

  const mm = String(Math.floor(cd / 60)).padStart(2, "0");
  const ss = String(Math.floor(cd % 60)).padStart(2, "0");

  return (
    <div className="min-h-screen pb-24">
      <PageHero eyebrow="Hospital pharmacy" title="Meds ready," accent="before you even arrive.">
        <ul className="mt-7 max-w-xl space-y-2.5">
          {HERO_POINTS.map((t, i) => (
            <motion.li
              key={t}
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.1, duration: 0.5 }}
              className="flex items-start gap-3 text-[15px] leading-[1.7] text-eggplant-500"
            >
              <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-eggplant-600" />
              {t}
            </motion.li>
          ))}
        </ul>
      </PageHero>

      {/* interactive section */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          {/* ---------------- interactive card ---------------- */}
          <div className="card-plum order-1 self-start p-7 sm:p-9">
            <AnimatePresence mode="wait">
              {/* -------- stage: form -------- */}
              {phase === "form" && (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="font-display text-[1.7rem] font-semibold text-eggplant-800">
                      Check what&rsquo;s ready
                    </h2>
                    <span className="fn-pill !px-3 !py-1.5 whitespace-nowrap">
                      <span className="dot" />
                      Pharmacy
                    </span>
                  </div>
                  <p className="mt-1 text-[13.5px] text-eggplant-400">
                    Enter the phone number you booked with — or your booking reference.
                  </p>

                  <div className="mt-7">
                    <label className="field-label" htmlFor="phlookup">Phone number or booking reference</label>
                    <input
                      id="phlookup"
                      className={`field-input font-mono ${error ? "field-input-error" : ""}`}
                      placeholder="050 123 4567 · or CS-26-XXXX"
                      value={lookup}
                      onChange={(e) => setLookup(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && checkMeds()}
                    />
                  </div>

                  {error && (
                    <motion.p
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-5 flex items-start gap-2 rounded-sm bg-blush-600/10 px-4 py-3 text-[13px] font-medium text-blush-600"
                    >
                      <svg className="mt-0.5 shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
                      {error}
                    </motion.p>
                  )}

                  <button onClick={() => checkMeds()} disabled={submitting} className="btn-primary mt-7 w-full disabled:opacity-60">
                    {submitting ? "Checking…" : "Check my meds"}
                  </button>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[12.5px] text-eggplant-400">
                    <span>No booking yet?</span>
                    <Link href="/book" className="-my-2 inline-block py-2 font-bold text-eggplant-500 underline decoration-eggplant-200 underline-offset-4 hover:text-eggplant-700">
                      Book a visit first
                    </Link>
                    <span aria-hidden>·</span>
                    <button onClick={() => checkMeds(true)} className="-my-2 inline-block py-2 font-bold text-eggplant-500 underline decoration-eggplant-200 underline-offset-4 transition-colors hover:text-eggplant-700">
                      Open the demo record
                    </button>
                  </div>
                </motion.div>
              )}

              {/* -------- stage: profile -------- */}
              {phase === "profile" && profile && (
                <motion.div
                  key="profile"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="font-display text-[1.7rem] font-semibold text-eggplant-800">
                      Ready for you, {profile.patient.name.split(" ")[0]}
                    </h2>
                    <span className="fn-pill !px-3 !py-1.5 whitespace-nowrap">
                      <span className="dot" />
                      {profile.regulars.length} regular meds
                    </span>
                  </div>
                  <p className="mt-1 text-[13.5px] text-eggplant-400">
                    Pre-approved via {DEMO_INSURER.name} and prepared in advance — collect after your consultation.
                  </p>

                  {/* regular meds */}
                  <ul className="mt-6">
                    {profile.regulars.map((m, i) => (
                      <motion.li
                        key={m.name}
                        initial={{ opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.15 + i * 0.1, duration: 0.45 }}
                        className="flex items-center gap-4 border-b border-eggplant-200/60 py-4 last:border-b-0"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-eggplant-100 text-eggplant-600">
                          <PillIcon />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] font-bold text-eggplant-700">
                            {m.name} <span className="font-semibold text-eggplant-500">{m.dose}</span>
                          </p>
                          <p className="mt-0.5 text-[12.5px] text-eggplant-400">
                            {m.form}{m.for ? ` · ${m.for}` : ""}
                          </p>
                        </div>
                        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-eggplant-600/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-eggplant-600">
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          Pre-approved
                        </span>
                      </motion.li>
                    ))}
                  </ul>

                  {/* earlier new prescriptions, if any */}
                  {profile.news.length > 0 && (
                    <div className="mt-6 rounded-md border border-blush-200/70 bg-blush-100/50 p-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-eggplant-400">
                        New prescriptions from this visit
                      </p>
                      <ul className="mt-3 space-y-2.5">
                        {profile.news.map((n) => (
                          <li key={n.id} className="flex items-center gap-3 text-[13px] text-eggplant-600">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blush-400/40 text-blush-600">
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            </span>
                            <span className="font-bold">{n.medication}</span>
                            <span className="text-eggplant-400">{n.dose}</span>
                            <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-eggplant-400">approved</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* new prescription block */}
                  <div className="mt-7 border-t border-dashed border-eggplant-300/70 pt-6">
                    <p className="text-[13.5px] leading-relaxed text-eggplant-500">
                      Doctor prescribing something <strong className="font-semibold text-eggplant-700">new</strong> today?
                      The app sends it to {DEMO_INSURER.name} automatically — authorization takes about 10 minutes.
                    </p>
                    {error && <p className="mt-3 rounded-sm bg-blush-600/10 px-4 py-3 text-[13px] font-medium text-blush-600">{error}</p>}
                    <button onClick={sendNewRx} disabled={submitting} className="btn-primary mt-5 w-full disabled:opacity-60">
                      {submitting ? "Sending…" : "Simulate: my doctor sends a new prescription"}
                    </button>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <p className="text-[12px] text-eggplant-400">
                        Pickup: {profile.pickup.counter} · {profile.pickup.location}
                      </p>
                      <button onClick={reset} className="font-mono text-[11px] uppercase tracking-[0.07em] text-eggplant-400 transition-colors hover:text-eggplant-700">
                        Check another patient
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* -------- stage: rx in flight -------- */}
              {phase === "rx" && rx && (
                <motion.div
                  key="rx"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="font-display text-[1.7rem] font-semibold text-eggplant-800">
                      New prescription <span className="font-mono text-[13px] text-eggplant-300">{rx.id}</span>
                    </h2>
                    <span className="flex items-center gap-2 rounded-full bg-eggplant-200/70 px-3 py-1.5 text-[11px] font-bold text-eggplant-500">
                      <span className="h-1.5 w-1.5 animate-ping rounded-full bg-eggplant-600" />
                      LIVE
                    </span>
                  </div>
                  <p className="mt-1 text-[13.5px] text-eggplant-400">
                    {rx.medication} {rx.dose} · {rx.form} · via {rx.via}
                  </p>

                  {/* countdown */}
                  <div className="mt-6 flex items-center justify-between rounded-md border border-eggplant-200/70 bg-eggplant-950 px-6 py-5 text-beige-100">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-beige-200/60">
                        Authorization ETA
                      </p>
                      <AnimatePresence mode="popLayout">
                        <motion.p
                          key={mm + ss}
                          initial={{ y: 8, opacity: 0.4 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ duration: 0.18 }}
                          className="font-display text-[2.6rem] font-semibold leading-none text-beige-50 tabular-nums"
                        >
                          {mm}:{ss}
                        </motion.p>
                      </AnimatePresence>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-blush-200">
                        ≈ {rx.etaMinutes} min in production
                      </p>
                      <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-beige-200/50">
                        compressed for this demo
                      </p>
                    </div>
                  </div>

                  {/* 3-stage timeline */}
                  <ol className="mt-7 space-y-0">
                    {RX_STAGES.map((s, i) => {
                      const state = stage > i ? "done" : stage === i ? "active" : "todo";
                      return (
                        <li key={s.t} className="relative flex gap-5 pb-7 last:pb-0">
                          {i < RX_STAGES.length - 1 && (
                            <span
                              className={`absolute left-[17px] top-9 h-[calc(100%-34px)] w-[2px] rounded-full transition-colors duration-700 ${
                                state === "done" ? "bg-eggplant-600" : "bg-eggplant-200/70"
                              }`}
                            />
                          )}
                          <span
                            className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-500 ${
                              state === "done"
                                ? "border-eggplant-500 bg-eggplant-600 text-beige-50"
                                : state === "active"
                                ? "border-eggplant-500 bg-eggplant-800 shadow-glow"
                                : "border-eggplant-200/80 bg-white/80"
                            }`}
                          >
                            {state === "done" ? (
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            ) : (
                              <span className={`h-2 w-2 rounded-full ${state === "active" ? "animate-ping bg-eggplant-600" : "bg-eggplant-200/70"}`} />
                            )}
                          </span>
                          <div className="pt-1.5">
                            <p className={`text-[14.5px] font-bold transition-colors duration-500 ${state === "todo" ? "text-eggplant-200" : "text-eggplant-700"}`}>
                              {s.t}
                            </p>
                            <p className={`mt-0.5 text-[12.5px] transition-colors duration-500 ${state === "todo" ? "text-eggplant-200" : "text-eggplant-400"}`}>
                              {s.d}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </motion.div>
              )}

              {/* -------- stage: done — collect ticket -------- */}
              {phase === "done" && rx && (
                <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                  <div className="text-center">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 220, damping: 14, delay: 0.1 }}
                      className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-eggplant-600 text-beige-50"
                    >
                      <span className="absolute inset-0 animate-pulse-ring rounded-full border-2 border-eggplant-300/70" />
                      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 12.5l5 5L20 6.5" pathLength={1} className="check-draw" style={{ animationDelay: "0.4s" }} />
                      </svg>
                    </motion.div>
                    <h2 className="mt-7 font-display text-[1.9rem] font-semibold text-eggplant-800">
                      Approved — collecting is easy
                    </h2>
                    <p className="mt-1.5 text-[14px] text-eggplant-400">
                      The pharmacy is preparing it now. You&rsquo;ll get a ready notification.
                    </p>
                  </div>

                  {/* collect ticket */}
                  <motion.div
                    initial={{ y: 30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    className="ticket-notch relative mx-auto mt-8 max-w-md overflow-hidden rounded-md border border-eggplant-200/80 bg-white p-7 text-eggplant-600 shadow-card"
                    style={{ ["--notch" as string]: "#F2EBE2" }}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-eggplant-500/70">New prescription</p>
                        <p className="font-display text-[2.1rem] font-semibold leading-tight text-eggplant-700">{rx.medication}</p>
                      </div>
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blush-400/30 text-blush-600">
                        <PillIcon className="!h-6 !w-6" />
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-eggplant-500">{rx.dose} · {rx.form} · {rx.id}</p>
                    <div className="mt-5 grid grid-cols-3 gap-3 border-t border-eggplant-200/60 pt-5 text-center">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-eggplant-500/70">Approved in</p>
                        <p className="mt-1 font-display text-lg font-semibold">~{rx.etaMinutes} min</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-eggplant-500/70">Via</p>
                        <p className="mt-1 font-display text-lg font-semibold">{rx.via}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-eggplant-500/70">Collect at</p>
                        <p className="mt-1 font-display text-lg font-semibold">{rx.counter}</p>
                      </div>
                    </div>
                    <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-eggplant-50">
                      <motion.div
                        initial={{ width: "52%" }}
                        animate={{ width: "92%" }}
                        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-eggplant-600 to-blush-300"
                      />
                    </div>
                  </motion.div>

                  <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Link href="/book" className="btn-primary">Book a follow-up</Link>
                    <button onClick={reset} className="btn-ghost">Check another patient</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ---------------- side panel ---------------- */}
          <div className="order-2 space-y-8">
            <div className="img-arch relative aspect-[4/4.2] overflow-hidden shadow-soft ring-1 ring-eggplant-200/70">
              <Image
                src="/images/pharmacy-counter.jpg"
                alt="A hospital pharmacy dispensing counter with medication shelves"
                fill
                sizes="(max-width: 1024px) 90vw, 480px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-eggplant-950/60 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 rounded-sm border border-eggplant-200/70 bg-eggplant-950/75 px-4 py-3.5 backdrop-blur-md">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-beige-200/70">{PHARMACY.location}</p>
                <p className="mt-1 font-display text-[1.4rem] font-semibold text-beige-50">{PHARMACY.hours}</p>
              </div>
            </div>

            <ol className="card-plum space-y-6 p-7">
              {COLLECT_STEPS.map((s, i) => (
                <motion.li
                  key={s.t}
                  initial={{ opacity: 0, x: -18 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.12, duration: 0.55 }}
                  className="flex gap-4"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-eggplant-200/70 font-display text-[15px] font-semibold text-eggplant-500">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-[15px] font-bold text-eggplant-700">{s.t}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-eggplant-400">{s.d}</p>
                  </div>
                </motion.li>
              ))}
            </ol>

            <div className="rounded-md border border-dashed border-eggplant-600/40 bg-blush-grad p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-eggplant-300">If your doctor prescribes something new</p>
              <ul className="mt-3 space-y-2">
                {AUTO_POINTS.map((t) => (
                  <li key={t} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-eggplant-500">
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-eggplant-600" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* short point-based recap — manual instructions, not marketing */}
      <section className="mx-auto mt-20 max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="rounded-md border border-dashed border-eggplant-600/40 bg-blush-grad px-7 py-7 sm:px-9">
            <p className="font-mono text-[10.5px] font-normal uppercase tracking-[0.18em] text-eggplant-400">
              Using this page
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HOWTO.map((h, i) => (
                <motion.div
                  key={h}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08, duration: 0.5 }}
                  className="flex items-start gap-3"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-eggplant-600 font-mono text-[11px] font-bold text-beige-50">
                    {i + 1}
                  </span>
                  <p className="text-[13.5px] leading-relaxed text-eggplant-600">{h}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      <Footer />
    </div>
  );
}
