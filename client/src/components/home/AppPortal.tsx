"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Reveal, { staggerParent, staggerChild } from "@/components/Reveal";
import { DOCTORS } from "@/lib/data";

/* ------------------------------------------------------------------ */
/* live queue mini-state (mirrors the board driving /queue)            */
/* ------------------------------------------------------------------ */
type LiveState = {
  nowServing: number;
  doctor: string;
  room: string;
  waiting: number;
  consulting: number;
  at: Date;
};

function LiveQueueMini() {
  const [live, setLive] = useState<LiveState | null>(null);

  useEffect(() => {
    let stop = false;
    async function poll() {
      try {
        const res = await fetch("/api/queue");
        if (!res.ok) return;
        const data = await res.json();
        if (!data.ok || stop) return;
        const q = data.queue?.[0];
        if (!q) return;
        setLive({
          nowServing: q.nowServing,
          doctor: q.name,
          room: q.room,
          waiting: data.queue.reduce((a: number, r: { waiting: number }) => a + r.waiting, 0),
          consulting: data.queue.filter((r: { status: string }) => r.status === "consulting").length,
          at: new Date(),
        });
      } catch {
        /* offline-tolerant */
      }
    }
    poll();
    const t = setInterval(poll, 8000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, []);

  if (!live) {
    return (
      <div className="flex h-full min-h-[300px] items-center justify-center">
        <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-beige-200/60">
          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-beige-100/70" />
          Reaching the front desk…
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-beige-200/70">
          {live.doctor}
        </p>
        <span className="fn-pill-light !px-3 !py-1">
          <span className="dot" />
          LIVE
        </span>
      </div>

      <div className="mt-4 flex items-baseline gap-3">
        <AnimatePresence mode="popLayout">
          <motion.span
            key={live.nowServing}
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -18, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-[3.6rem] font-light leading-none text-beige-50"
          >
            T-{String(live.nowServing).padStart(3, "0")}
          </motion.span>
        </AnimatePresence>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-blush-200">
          now serving
        </span>
      </div>

      <p className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-beige-200/60">
        {live.room} · updated{" "}
        {live.at.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
      </p>

      <div className="mt-auto grid grid-cols-2 gap-3 pt-6">
        <div className="rounded-sm border border-beige-100/15 bg-eggplant-950/40 px-4 py-3.5">
          <p className="font-display text-[1.7rem] font-light leading-none text-beige-50">{live.waiting}</p>
          <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-beige-200/60">
            in queue now
          </p>
        </div>
        <div className="rounded-sm border border-beige-100/15 bg-eggplant-950/40 px-4 py-3.5">
          <p className="font-display text-[1.7rem] font-light leading-none text-beige-50">{live.consulting}</p>
          <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-beige-200/60">
            doctors consulting
          </p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* mini Emirates ID scan visual (loops while in view)                   */
/* ------------------------------------------------------------------ */
function ScanMini() {
  return (
    <div className="relative w-fit rounded-md border border-eggplant-900 bg-eggplant-950 p-6">
      <div className="relative overflow-hidden rounded-sm bg-beige-50 p-5">
        <div className="relative w-[190px] rounded-[14px] border-2 border-eggplant-200/70 bg-white p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-eggplant-200/70 font-display text-lg font-semibold text-eggplant-500">
              A
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="h-2 w-4/5 rounded bg-eggplant-200/70" />
              <div className="h-2 w-3/5 rounded bg-eggplant-100" />
              <div className="h-2 w-2/5 rounded bg-eggplant-200/70" />
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-eggplant-200/70 pt-2.5">
            <span className="font-mono text-[9px] tracking-[0.14em] text-eggplant-400">784-****-*****</span>
            <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-eggplant-300">UAE</span>
          </div>
          {/* looping scan line */}
          <div className="pointer-events-none absolute inset-0">
            <div className="relative h-full w-full animate-scan-line">
              <div className="h-[3px] w-full rounded-full bg-blush-300 shadow-[0_0_14px_rgba(194,156,174,0.9)]" />
            </div>
          </div>
        </div>
        {/* corner brackets */}
        {[
          "top-2.5 left-2.5 border-l-2 border-t-2 rounded-tl-md",
          "top-2.5 right-2.5 border-r-2 border-t-2 rounded-tr-md",
          "bottom-2.5 left-2.5 border-l-2 border-b-2 rounded-bl-md",
          "bottom-2.5 right-2.5 border-r-2 border-b-2 rounded-br-md",
        ].map((pos, i) => (
          <span key={i} className={`pointer-events-none absolute h-6 w-6 border-beige-100/70 ${pos}`} />
        ))}
      </div>
      <p className="mt-3 flex items-center justify-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.16em] text-beige-200/70">
        <span className="h-1.5 w-1.5 animate-ping rounded-full bg-blush-300" />
        Scanning Emirates ID…
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* the portal                                                          */
/* ------------------------------------------------------------------ */
export default function AppPortal() {
  const docs = [DOCTORS[0], DOCTORS[2], DOCTORS[4]];

  return (
    <section className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">The webapp</p>
              <h2 className="mt-4 font-display text-[clamp(1.9rem,3.4vw,2.8rem)] font-light leading-[1.08] text-balance text-eggplant-700">
                Open the app. It&rsquo;s{" "}
                <em className="italic text-eggplant-600">already running.</em>
              </h2>
            </div>
            <p className="max-w-sm text-[13.5px] leading-relaxed text-eggplant-400">
              No downloads, no kiosks. The same pages patients use on their
              phones run right here — five doors, live data, working buttons.
            </p>
          </div>
        </Reveal>

        <motion.div
          variants={staggerParent}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-70px" }}
          className="mt-12 grid gap-6 lg:grid-cols-2"
        >
          {/* ---------------- BOOK ---------------- */}
          <motion.div variants={staggerChild}>
            <Link
              href="/book"
              className="group flex h-full flex-col rounded-md border border-eggplant-200/80 bg-white/85 p-7 shadow-card backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-eggplant-400">
                    Booking desk
                  </p>
                  <h3 className="mt-2 font-display text-[1.5rem] font-semibold text-eggplant-800">
                    Book a doctor
                  </h3>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-sm bg-eggplant-600 text-beige-50 transition-transform duration-300 group-hover:-translate-y-1">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M16 3v4M8 3v4M3 11h18" />
                  </svg>
                </span>
              </div>

              {/* doctor strip */}
              <div className="mt-7 grid grid-cols-3 gap-4">
                {docs.map((d) => (
                  <div key={d.id} className="text-center">
                    <span className="img-arch relative mx-auto block aspect-square w-full max-w-[104px] overflow-hidden ring-1 ring-eggplant-200/70">
                      <Image src={d.photo} alt={d.name} fill sizes="120px" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                    </span>
                    <p className="mt-2.5 min-h-[2.4em] text-[12.5px] font-bold leading-tight text-eggplant-700">{d.name}</p>
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-eggplant-400">{d.specialty}</p>
                    <p className="mt-1 font-mono text-[9.5px] text-eggplant-500">{d.nextSlot}</p>
                  </div>
                ))}
              </div>

              <div className="mt-auto flex flex-col items-start gap-2 border-t border-eggplant-200/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-eggplant-400">
                  Phone + Emirates ID · 4-step flow
                </p>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.07em] text-eggplant-600">
                  Open booking
                  <svg className="transition-transform duration-300 group-hover:translate-x-1.5" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </span>
              </div>
            </Link>
          </motion.div>

          {/* ---------------- CHECK-IN ---------------- */}
          <motion.div variants={staggerChild}>
            <Link
              href="/checkin"
              className="group flex h-full flex-col rounded-md border border-eggplant-200/80 bg-blush-grad p-7 shadow-card backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-eggplant-400">
                    Arrival desk
                  </p>
                  <h3 className="mt-2 font-display text-[1.5rem] font-semibold text-eggplant-800">
                    Check in at the door
                  </h3>
                  <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-eggplant-500">
                    Mark yourself present, hold your Emirates ID to the camera,
                    take a seat. Your token is live in seconds.
                  </p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-blush-500 text-beige-50 transition-transform duration-300 group-hover:-translate-y-1">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
                    <path d="M7 12h10" />
                  </svg>
                </span>
              </div>

              <div className="mt-7 flex flex-1 items-center justify-center pb-2">
                <ScanMini />
              </div>

              <div className="mt-auto flex flex-col items-start gap-2 border-t border-eggplant-200/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-eggplant-400">
                  Identity verified · ~38 s
                </p>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.07em] text-eggplant-600">
                  Open check-in
                  <svg className="transition-transform duration-300 group-hover:translate-x-1.5" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </span>
              </div>
            </Link>
          </motion.div>

          {/* ---------------- SCAN (live identity) ---------------- */}
          <motion.div variants={staggerChild}>
            <Link
              href="/scan"
              className="group flex h-full flex-col rounded-md border border-eggplant-200/80 bg-white/85 p-7 shadow-card backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-eggplant-400">
                    Verification desk
                  </p>
                  <h3 className="mt-2 font-display text-[1.5rem] font-semibold text-eggplant-800">
                    Scan ID &amp; face — live
                  </h3>
                  <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-eggplant-500">
                    Front of the card, back MRZ, then your face. Real OCR and face
                    detection, straight off the camera — no uploads.
                  </p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-blush-500 text-beige-50 transition-transform duration-300 group-hover:-translate-y-1">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
                    <path d="M7 8.5h4M7 12h8M7 15.5h6" />
                  </svg>
                </span>
              </div>

              {/* mini viewfinder */}
              <div className="mt-7 flex flex-1 items-center justify-center py-1">
                <ScanMini />
              </div>

              <div className="mt-auto flex flex-col items-start gap-2 border-t border-eggplant-200/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-eggplant-400">
                  3 live scans · on-device
                </p>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.07em] text-eggplant-600">
                  Open scanner
                  <svg className="transition-transform duration-300 group-hover:translate-x-1.5" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </span>
              </div>
            </Link>
          </motion.div>

          {/* ---------------- QUEUE (live) ---------------- */}
          <motion.div variants={staggerChild}>
            <div
              role="region"
              aria-label="Live queue board preview"
              className="group relative flex h-full min-h-[300px] flex-col overflow-hidden rounded-md border border-eggplant-800 bg-plum-grad p-7 shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:shadow-glow sm:p-8"
            >
              <Image
                src="/images/hospital-glass.jpg"
                alt=""
                aria-hidden
                fill
                sizes="(max-width: 1024px) 90vw, 600px"
                className="object-cover opacity-[0.16]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-eggplant-950/70 to-transparent" />

              <div className="relative flex h-full flex-col">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-beige-200/70">
                      Queue board
                    </p>
                    <h3 className="mt-2 font-display text-[1.5rem] font-semibold text-beige-50">
                      The waiting room, right now
                    </h3>
                  </div>
                  <Link
                    href="/queue"
                    className="btn-outline-light w-fit !px-5 !py-2.5 text-[11px] opacity-90 transition-opacity hover:opacity-100"
                  >
                    Open board
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </Link>
                </div>

                <div className="relative mt-6 flex-1">
                  <LiveQueueMini />
                </div>
              </div>
            </div>
          </motion.div>

          {/* ---------------- PHARMACY (wide) ---------------- */}
          <motion.div variants={staggerChild} className="lg:col-span-2">
            <Link
              href="/pharmacy"
              className="group flex h-full flex-col gap-7 rounded-md border border-blush-200/70 bg-blush-100/60 p-7 shadow-card backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover sm:p-8 lg:flex-row lg:items-center"
            >
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-eggplant-400">
                  Pharmacy desk
                </p>
                <h3 className="mt-2 font-display text-[1.5rem] font-semibold text-eggplant-800">
                  Collect your meds without the wait
                </h3>
                <ul className="mt-3 space-y-2">
                  {["Regular medications — pre-approved and prepared in advance.", "New prescriptions — sent automatically, about 10 minutes.", "Collect at the counter right after your consultation."].map((t) => (
                    <li key={t} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-eggplant-500">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-eggplant-600" />
                      {t}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-[0.12em] text-eggplant-400">
                  <span>Pharmacy Counter 2 · Ground Floor</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.07em] text-eggplant-600">
                    Open pharmacy
                    <svg className="transition-transform duration-300 group-hover:translate-x-1.5" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </span>
                </div>
              </div>

              {/* ready-meds preview */}
              <div className="flex shrink-0 flex-col gap-3 rounded-md border border-eggplant-200/70 bg-white/80 p-5 lg:w-[290px]">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-eggplant-400">
                  Ready meds preview
                </p>
                {["Metformin 500 mg", "Atorvastatin 20 mg"].map((m) => (
                  <span key={m} className="flex items-center gap-3 rounded-sm bg-eggplant-50 px-4 py-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-eggplant-600/10 text-eggplant-600">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><g transform="rotate(45 12 12)"><rect x="9" y="4" width="6" height="16" rx="3" /><path d="M12 4v4" /></g></svg>
                    </span>
                    <span className="text-[13px] font-bold text-eggplant-700">{m}</span>
                    <span className="ml-auto text-[10px] font-bold uppercase tracking-[0.1em] text-eggplant-500">Ready</span>
                  </span>
                ))}
                <span className="flex items-center gap-3 rounded-sm bg-eggplant-950 px-4 py-3">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blush-300 opacity-70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-blush-300" />
                  </span>
                  <span className="text-[11.5px] font-semibold text-beige-100">New prescription — approved in ~10 min</span>
                </span>
              </div>
            </Link>
          </motion.div>

        </motion.div>
      </div>
    </section>
  );
}
