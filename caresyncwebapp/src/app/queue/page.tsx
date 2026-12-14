"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import PageHero from "@/components/PageHero";
import Reveal from "@/components/Reveal";
import Counter from "@/components/Counter";
import Footer from "@/components/Footer";

type QueueRow = {
  doctorId: string;
  name: string;
  initials: string;
  photo: string;
  specialty: string;
  room: string;
  nowServing: number;
  waiting: number;
  avgConsult: number;
  status: "consulting" | "on-break";
  nextSlot: string;
};

export default function QueuePage() {
  const [rows, setRows] = useState<QueueRow[] | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [lookup, setLookup] = useState("");
  const [myPos, setMyPos] = useState<null | { token: string; ahead: number; estWait: number; doctor: string; room: string }>(null);
  const [lookupErr, setLookupErr] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  async function poll() {
    try {
      const res = await fetch("/api/queue");
      if (!res.ok) return;
      const data = await res.json();
      if (data.ok) {
        setRows(data.queue);
        setUpdatedAt(new Date());
      }
    } catch {
      /* offline-tolerant: keep last snapshot */
    }
  }

  useEffect(() => {
    poll();
    timer.current = setInterval(poll, 8000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  async function findMine() {
    setLookupErr("");
    setMyPos(null);
    const ref = lookup.trim().toUpperCase();
    if (!ref) {
      setLookupErr("Enter your booking reference (CS-26-…) or token (T-…).");
      return;
    }
    try {
      const res = await fetch(`/api/appointments?ref=${encodeURIComponent(ref)}`);
      const data = await res.json();
      if (!data.ok) {
        setLookupErr("No live visit found with that reference. Book first, then check in.");
        return;
      }
      const b = data.booking;
      if (b.status === "booked") {
        setMyPos({
          token: b.queueNo ? `T-${String(b.queueNo).padStart(3, "0")}` : "at check-in",
          ahead: "queueNo" in b && b.queueNo ? b.queueNo - 1 : 5,
          estWait: 20,
          doctor: b.doctorName,
          room: "assigned on arrival",
        });
      } else {
        setMyPos({
          token: `T-${String(b.queueNo ?? 42).padStart(3, "0")}`,
          ahead: Math.max(0, (b.queueNo ?? 42) - 1),
          estWait: Math.max(5, (b.queueNo ?? 6) * 4),
          doctor: b.doctorName,
          room: "in clinic now",
        });
      }
    } catch {
      setLookupErr("Network hiccup — try again.");
    }
  }

  return (
    <div className="min-h-screen pb-24">
      <PageHero eyebrow="Live queue board" title="Every room," accent="in real time.">
        <ul className="mt-7 max-w-xl space-y-2.5">
          {[
            "Numbers move live — every doctor, every room.",
            "Enter your reference to find your place in line.",
            "Watch from anywhere — no plastic chair required.",
          ].map((t) => (
            <li key={t} className="flex items-start gap-3 text-[15px] leading-[1.7] text-eggplant-500">
              <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-eggplant-600" />
              {t}
            </li>
          ))}
        </ul>
      </PageHero>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* status bar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-md border border-eggplant-200/80 bg-white/85 px-6 py-4 shadow-card backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-eggplant-600 opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-eggplant-600" />
            </span>
            <p className="text-[13px] font-semibold text-eggplant-600">
              Live board running
              {updatedAt && (
                <span className="ml-2 font-mono text-[12px] font-medium text-eggplant-300">
                  · updated {updatedAt.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-5">
            {rows && (
              <>
                <p className="text-[12px] font-bold uppercase tracking-wider text-eggplant-300">
                  <span className="text-eggplant-600">
                    <Counter to={rows.reduce((a, r) => a + r.waiting, 0)} />
                  </span>{" "}
                  patients in flow
                </p>
                <p className="hidden text-[12px] font-bold uppercase tracking-wider text-eggplant-300 sm:block">
                  {rows.filter((r) => r.status === "consulting").length} consulting now
                </p>
              </>
            )}
          </div>
        </div>

        {/* board */}
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {rows === null
            ? // skeleton shimmer
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="card-plum h-[210px] animate-pulse p-6">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-sm bg-eggplant-200/70" />
                    <div className="flex-1 space-y-2.5">
                      <div className="h-3.5 w-2/3 rounded bg-eggplant-200/70" />
                      <div className="h-2.5 w-1/2 rounded bg-eggplant-200/70" />
                    </div>
                  </div>
                </div>
              ))
            : rows.map((r, i) => (
                <motion.div
                  key={r.doctorId}
                  initial={{ opacity: 0, y: 26 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -5 }}
                  className="group relative overflow-hidden rounded-md border border-eggplant-200/80 bg-white/85 p-6 shadow-card backdrop-blur-sm transition-shadow hover:shadow-card-hover"
                >
                  {/* header */}
                  <div className="flex items-start gap-4">
                    <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-sm ring-1 ring-eggplant-200/70">
                      <Image src={r.photo} alt={r.name} fill sizes="96px" className="object-cover" />
                      {r.status === "on-break" && <span className="absolute inset-0 bg-eggplant-950/50" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-[1.15rem] font-semibold leading-tight text-eggplant-800">{r.name}</p>
                      <p className="mt-0.5 text-[12px] font-semibold text-eggplant-500">{r.specialty}</p>
                      <p className="text-[11px] text-eggplant-500">{r.room}</p>
                      <span
                        className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                          r.status === "consulting" ? "bg-eggplant-600/10 text-eggplant-600" : "bg-eggplant-200/60 text-eggplant-500"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${r.status === "consulting" ? "animate-ping bg-eggplant-600" : "bg-eggplant-400"}`} />
                        {r.status === "consulting" ? "Consulting" : "On break"}
                      </span>
                    </div>
                  </div>

                  {/* now serving flip */}
                  <div className="mt-5 flex items-end justify-between border-t border-eggplant-200/70 pt-5">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-eggplant-500">Now serving</p>
                      <div className="mt-1.5 flex items-baseline gap-2">
                        <AnimatePresence mode="popLayout">
                          <motion.span
                            key={r.nowServing}
                            initial={{ y: 14, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: -14, opacity: 0 }}
                            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                            className="font-display text-[2.4rem] font-semibold leading-none text-eggplant-700"
                          >
                            T-{String(r.nowServing).padStart(3, "0")}
                          </motion.span>
                        </AnimatePresence>
                        <span className="text-[11px] font-bold text-eggplant-500">▲ updated</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-eggplant-500">In queue</p>
                      <p className="mt-1.5 font-display text-3xl font-semibold leading-none text-eggplant-600">{r.waiting}</p>
                      <p className="mt-1 text-[10.5px] font-semibold text-eggplant-500">~{Math.round((r.waiting * r.avgConsult) / 5) * 5} min to clear</p>
                    </div>
                  </div>
                </motion.div>
              ))}
        </div>

        {/* my position lookup */}
        <Reveal delay={0.1} className="mt-12">
          <div className="relative overflow-hidden rounded-md bg-plum-grad p-8 text-beige-100 shadow-soft sm:p-10">
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-beige-100/15" />
            <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-eggplant-600/20 blur-[100px]" />

            <div className="relative grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
              <div>
                <p className="eyebrow eyebrow-light">Where am I?</p>
                <h2 className="mt-4 font-display text-[clamp(1.8rem,3vw,2.6rem)] font-semibold leading-tight text-beige-50">
                  Find your place in the queue.
                </h2>
                <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-beige-200/75">
                  Enter the booking reference from your confirmation. We&rsquo;ll show
                  your token, who&rsquo;s ahead of you, and a live estimate — the
                  same numbers the front desk sees.
                </p>

                <div className="mt-7 flex max-w-md flex-col gap-3 sm:flex-row">
                  <input
                    className="w-full min-w-0 flex-1 rounded-full border border-beige-100/50 bg-beige-100/90 px-5 py-3.5 font-mono text-[14px] uppercase tracking-wide text-eggplant-700 placeholder:text-eggplant-400/70 backdrop-blur-sm transition-all focus:border-eggplant-300 focus:outline-none focus:ring-4 focus:ring-eggplant-600/20"
                    placeholder="CS-26-XXXX"
                    value={lookup}
                    onChange={(e) => setLookup(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === "Enter" && findMine()}
                  />
                  <button onClick={findMine} className="btn-outline-light shrink-0 whitespace-nowrap">
                    Find me
                  </button>
                </div>
                {lookupErr && <p className="mt-3 max-w-md text-[13px] font-medium text-blush-200">{lookupErr}</p>}
              </div>

              {/* position card */}
              <AnimatePresence mode="wait">
                {myPos ? (
                  <motion.div
                    key="pos"
                    initial={{ opacity: 0, y: 26, rotate: 1.5 }}
                    animate={{ opacity: 1, y: 0, rotate: 1.5 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    className="ticket-notch relative mx-auto w-full max-w-sm rounded-md border border-eggplant-200/80 bg-white p-7 shadow-card-hover backdrop-blur"
                    style={{ ["--notch" as string]: "#F2EBE2" }}
                  >
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-eggplant-500/70">Your token</p>
                    <p className="mt-1 font-display text-[2.8rem] font-semibold leading-none text-eggplant-700">{myPos.token}</p>
                    <div className="mt-5 grid grid-cols-2 gap-4 border-t border-eggplant-200/60 pt-5">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-eggplant-500/70">Ahead of you</p>
                        <p className="mt-1 font-display text-2xl font-semibold">{myPos.ahead}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-eggplant-500/70">Est. wait</p>
                        <p className="mt-1 font-display text-2xl font-semibold">~{myPos.estWait} min</p>
                      </div>
                    </div>
                    <p className="mt-4 text-[12px] text-eggplant-500/80">
                      {myPos.doctor} · {myPos.room}
                    </p>
                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-eggplant-100">
                      <motion.div
                        initial={{ width: "6%" }}
                        animate={{ width: "46%" }}
                        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-eggplant-600 to-beige-100"
                      />
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="relative mx-auto hidden aspect-[4/3] w-full max-w-sm overflow-hidden rounded-md ring-1 ring-beige-100/25 lg:block"
                  >
                    <Image src="/images/hospital-glass.jpg" alt="Glass hospital corridor" fill sizes="420px" className="object-cover opacity-80" />
                    <div className="absolute inset-0 bg-eggplant-950/60" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <p className="max-w-[240px] text-center font-display text-[1.35rem] font-medium italic leading-snug text-beige-50">
                        “The queue you can watch from anywhere.”
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </Reveal>

        {/* footer note */}
        <Reveal delay={0.15} className="mt-10">
          <div className="flex flex-col items-start justify-between gap-4 rounded-md border border-dashed border-eggplant-600/40 bg-blush-grad px-7 py-5 sm:flex-row sm:items-center">
            <p className="text-[13px] leading-relaxed text-eggplant-400">
              Take a seat and keep an eye on the board — your token will be called here, live.
            </p>
            <Link href="/book" className="btn-primary !px-6 !py-2.5 text-[13px]">
              Book a visit
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
          </div>
        </Reveal>
      </div>
      <Footer />
    </div>
  );
}
