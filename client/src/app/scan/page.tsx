"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import PageHero from "@/components/PageHero";
import Footer from "@/components/Footer";
import ScanFlow, { type ScanResult } from "@/components/scan/ScanFlow";

type CheckinResult = {
  ref: string;
  name: string;
  doctorName: string;
  room: string;
  time: string;
  queueNo: number;
  ahead: number;
  estWait: number;
  token: string;
};

const HOW = [
  { t: "Front of the card", d: "The camera reads the 15-digit ID number with on-device OCR — twice, to be sure." },
  { t: "Back of the card", d: "The three machine-readable lines are parsed, and their ICAO check digits are verified." },
  { t: "Your face, live", d: "A face detector locks onto you in the live feed and captures the frame. No uploads." },
];

export default function ScanPage() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [checkin, setCheckin] = useState<CheckinResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkinError, setCheckinError] = useState<string | null>(null);

  async function doCheckin() {
    if (!result) return;
    setChecking(true);
    setCheckinError(null);
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eid: result.eid.digits }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setCheckinError(data.error ?? "Check-in failed — please try again.");
        return;
      }
      setCheckin(data.checkin);
    } catch {
      setCheckinError("Network hiccup — please try again.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="min-h-screen pb-24">
      <PageHero eyebrow="Live identity scan" title="Scan. Verify." accent="Walk in.">
        <ul className="mt-7 max-w-xl space-y-2.5">
          {[
            "Emirates ID front, back and a live face scan — one flow.",
            "Real OCR and real face detection, on your device.",
            "No uploads. The camera is the only way in.",
          ].map((t) => (
            <li key={t} className="flex items-start gap-3 text-[15px] leading-[1.7] text-eggplant-500">
              <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-eggplant-600" />
              {t}
            </li>
          ))}
        </ul>
      </PageHero>

      <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[1.05fr_0.95fr]">
        {/* ---------------- scanner card ---------------- */}
        <div className="card-plum order-1 self-start p-6 sm:p-8">
          <h2 className="font-display text-[1.7rem] font-semibold text-eggplant-800">Verify your identity</h2>
          <p className="mt-1 text-[13.5px] text-eggplant-400">
            Three live scans — front, back, face. Hold each inside the frame.
          </p>
          <div className="mt-7">
            <ScanFlow onComplete={setResult} />
          </div>

          {/* verification summary + check-in */}
          <AnimatePresence>
            {result && !checkin && (
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="mt-7 rounded-md border border-eggplant-600/25 bg-white/90 p-6 shadow-card sm:p-7"
              >
                <div className="flex items-center gap-3">
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 15 }}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-eggplant-600 text-beige-50"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                  </motion.span>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-eggplant-400">Identity verified</p>
                    <p className="mt-0.5 break-all font-display text-[1.3rem] font-semibold text-eggplant-800">{result.eid.display}</p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                  {[
                    ["Name", result.name ?? "—"],
                    ["Date of birth", result.dob ?? "—"],
                    ["Sex", result.sex ?? "—"],
                    ["Nationality", result.nationality ?? "—"],
                    ["ID expiry", result.expiry ?? "—"],
                    ["Luhn check", result.eid.luhnOk ? "valid ✓" : "n/a"],
                  ].map(([k, v]) => (
                    <div key={k} className="min-w-0">
                      <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-eggplant-400">{k}</p>
                      <p className="mt-0.5 truncate text-[13.5px] font-medium text-eggplant-700">{v}</p>
                    </div>
                  ))}
                </div>

                {result.viaDemo && (
                  <p className="mt-4 rounded-sm bg-eggplant-50 px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-eggplant-400">
                    Demo patient record — the face scan was still live
                  </p>
                )}

                {checkinError && (
                  <p className="mt-4 rounded-sm bg-blush-600/10 px-4 py-3 text-[13px] font-medium text-blush-600">
                    {checkinError}
                  </p>
                )}

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button onClick={doCheckin} disabled={checking} className="btn-primary disabled:opacity-60">
                    {checking ? "Checking you in…" : "Check me in with this ID"}
                  </button>
                  <Link href="/book" className="btn-ghost">
                    Book an appointment instead
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* checked in — token ticket */}
          <AnimatePresence>
            {checkin && (
              <motion.div
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="mt-7 rounded-md border border-eggplant-200/80 bg-white p-7 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-eggplant-500/70">Your token</p>
                    <p className="font-display text-[2.4rem] font-semibold leading-none text-eggplant-700">{checkin.token}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-eggplant-500/70">Position</p>
                    <p className="font-display text-[2.4rem] font-semibold leading-none text-blush-500">#{checkin.queueNo}</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 border-t border-eggplant-200/60 pt-4 text-center">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-eggplant-500/70">Ahead of you</p>
                    <p className="mt-1 font-display text-xl font-semibold">{checkin.ahead}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-eggplant-500/70">Est. wait</p>
                    <p className="mt-1 font-display text-xl font-semibold">~{checkin.estWait} min</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-eggplant-500/70">Room</p>
                    <p className="mt-1 font-display text-xl font-semibold">{checkin.room.split(" ").slice(-1)}</p>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/queue" className="btn-primary">Watch the live board</Link>
                  <Link href="/pharmacy" className="btn-ghost">Pharmacy pickup</Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ---------------- side panel ---------------- */}
        <div className="order-2 space-y-8">
          <div className="img-arch relative aspect-[4/4.4] overflow-hidden shadow-soft ring-1 ring-eggplant-200/70">
            <Image
              src="/images/consult-room.jpg"
              alt="A hospital consultation room ready for a verified patient"
              fill
              sizes="(max-width: 1024px) 90vw, 480px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-eggplant-950/55 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 rounded-sm border border-eggplant-200/70 bg-eggplant-950/70 px-4 py-3.5 backdrop-blur-md">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-beige-200/70">Live scan, on device</p>
              <p className="mt-1 font-display text-2xl font-semibold text-beige-50">Camera only · no uploads</p>
            </div>
          </div>

          <ol className="card-plum space-y-6 p-7">
            {HOW.map((s, i) => (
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
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-eggplant-300">Accuracy, built in</p>
            <ul className="mt-3 space-y-2">
              {[
                "Every reading must repeat before it is accepted.",
                "MRZ check digits are recomputed and must match.",
                "Front and back numbers must agree with each other.",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-eggplant-500">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-eggplant-600" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
