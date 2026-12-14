"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import PageHero from "@/components/PageHero";
import Footer from "@/components/Footer";
import ScanFlow, { type ScanResult } from "@/components/scan/ScanFlow";

/* ------------------------------------------------------------------ */
/* page                                                                */
/* ------------------------------------------------------------------ */

type CheckinResult = {
  ref: string;
  name: string;
  doctorName: string;
  doctorPhoto: string;
  room: string;
  time: string;
  queueNo: number;
  ahead: number;
  estWait: number;
  token: string;
};

const STAGES = [
  { t: "Open the app at the door", d: "Tap Find my booking when you walk in." },
  { t: "Scan your Emirates ID", d: "Front, back, then your face — live on the camera." },
  { t: "Take your seat", d: "Your token is live on the board. It will call you." },
];

export default function CheckinPage() {
  const [ref, setRef] = useState("");
  const [phone, setPhone] = useState("");
  const [stage, setStage] = useState<"lookup" | "scanning" | "done">("lookup");
  const [error, setError] = useState("");
  const [booking, setBooking] = useState<{ ref: string; name: string; time: string; doctorName: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CheckinResult | null>(null);

  async function doLookup() {
    setError("");
    if (!ref.trim() && !phone.trim()) {
      setError("Enter your booking reference or the phone number you booked with.");
      return;
    }
    setSubmitting(true);
    try {
      const normPhone = phone.replace(/\s/g, "");
      // direct match by reference first…
      let res = ref.trim()
        ? await fetch(`/api/appointments?ref=${encodeURIComponent(ref.trim())}`)
        : null;
      let data = res && res.ok ? await res.json() : null;
      // …then fall back to the phone number used at booking
      if (!data?.ok && normPhone) {
        res = await fetch(`/api/appointments?phone=${encodeURIComponent(normPhone)}`);
        data = res.ok ? await res.json() : null;
      }
      if (data?.ok && data.booking) {
        setBooking({ ref: data.booking.ref, name: data.booking.name, time: data.booking.time, doctorName: data.booking.doctorName });
        setStage("scanning");
      } else {
        setError("We couldn't find that booking. Try the reference from your confirmation screen — or book one first.");
      }
    } catch {
      setError("Network hiccup — please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  /* The scan completed: the camera read the Emirates ID (front + back +
     face). Now check in with the scanned ID against this booking. */
  async function onScanComplete(scan: ScanResult) {
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: booking?.ref, phone: phone.replace(/\s/g, ""), eid: scan.eid.digits }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Check-in failed — please try again.");
        return;
      }
      setResult(data.checkin);
      setStage("done");
    } catch {
      setError("Network hiccup — please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setStage("lookup");
    setResult(null);
    setBooking(null);
    setRef("");
    setPhone("");
    setError("");
  }

  return (
    <div className="min-h-screen pb-24">
      <PageHero eyebrow="Digital check-in" title="Arrive. Scan." accent="That's the queue done.">
        <ul className="mt-7 max-w-xl space-y-2.5">
          {[
            "No registration counter, no paper token.",
            "Find your booking, then scan your Emirates ID and your face — live.",
            "Take a seat — the board calls your token.",
          ].map((t) => (
            <li key={t} className="flex items-start gap-3 text-[15px] leading-[1.7] text-eggplant-500">
              <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-eggplant-600" />
              {t}
            </li>
          ))}
        </ul>
      </PageHero>

      <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[1.05fr_0.95fr]">
        {/* ---------------- interactive card ---------------- */}
        <div className="card-plum order-1 self-start p-6 sm:p-8">
          <AnimatePresence mode="wait">
            {/* stage 1: lookup */}
            {stage === "lookup" && (
              <motion.div
                key="lookup"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
              >
                <h2 className="font-display text-[1.7rem] font-semibold text-eggplant-800">Find your visit</h2>
                <p className="mt-1 text-[13.5px] text-eggplant-400">
                  Enter the reference from your booking confirmation — or the phone number you booked with.
                </p>

                <div className="mt-7 space-y-5">
                  <div>
                    <label className="field-label" htmlFor="bkref">Booking reference</label>
                    <input
                      id="bkref"
                      className="field-input font-mono uppercase"
                      placeholder="CS-26-XXXX"
                      value={ref}
                      onChange={(e) => setRef(e.target.value.toUpperCase())}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="bkphone">Or phone number <span className="normal-case tracking-normal text-eggplant-300">(from the booking)</span></label>
                    <input
                      id="bkphone"
                      className="field-input"
                      placeholder="050 123 4567"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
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

                <button onClick={doLookup} disabled={submitting} className="btn-primary mt-7 w-full disabled:opacity-60">
                  {submitting ? "Looking…" : "Find my booking"}
                </button>
                <p className="mt-4 text-center text-[12.5px] text-eggplant-300">
                  Don&rsquo;t have one yet?{" "}
                  <Link href="/book" className="-my-2 inline-block py-2 font-bold text-eggplant-500 underline decoration-eggplant-200 underline-offset-4 hover:text-eggplant-700">
                    Book an appointment first
                  </Link>
                  {" · "}
                  <Link href="/scan" className="-my-2 inline-block py-2 font-bold text-eggplant-500 underline decoration-eggplant-200 underline-offset-4 hover:text-eggplant-700">
                    Or scan your ID now
                  </Link>
                </p>
              </motion.div>
            )}

            {/* stage 2: live scan — front, back, face */}
            {stage === "scanning" && (
              <motion.div
                key="scanning"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
              >
                <h2 className="font-display text-[1.7rem] font-semibold text-eggplant-800">Verify your identity</h2>
                <p className="mt-1 text-[13.5px] text-eggplant-400">
                  Booking {booking?.ref} · {booking?.doctorName} at {booking?.time}. Scan the front and back of
                  your Emirates ID, then your face.
                </p>

                <div className="mt-6">
                  <ScanFlow compact onComplete={onScanComplete} allowDemo={false} />
                </div>

                {submitting && (
                  <p className="mt-5 flex items-center justify-center gap-2.5 rounded-sm bg-eggplant-600/10 px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-eggplant-600">
                    <span className="h-1.5 w-1.5 animate-ping rounded-full bg-eggplant-600" />
                    Checking you in…
                  </p>
                )}
                {error && (
                  <p className="mt-5 rounded-sm bg-blush-600/10 px-4 py-3 text-[13px] font-medium text-blush-600">{error}</p>
                )}
                <button onClick={reset} className="btn-ghost mt-5 w-full !py-2.5">
                  Back to my booking details
                </button>
              </motion.div>
            )}

            {/* stage 3: done — token */}
            {stage === "done" && result && (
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
                    You&rsquo;re checked in, {result.name.split(" ")[0]}
                  </h2>
                  <p className="mt-1.5 text-[14px] text-eggplant-400">Take a seat — the board will call your token.</p>
                </div>

                {/* token ticket */}
                <motion.div
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="ticket-notch relative mx-auto mt-8 max-w-md overflow-hidden rounded-md border border-eggplant-200/80 bg-white p-7 text-eggplant-600 shadow-card"
                  style={{ ["--notch" as string]: "#F2EBE2" }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-eggplant-500/70">Your token</p>
                      <p className="font-display text-[2.6rem] font-semibold leading-none text-eggplant-700">{result.token}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-eggplant-500/70">Position</p>
                      <p className="font-display text-[2.6rem] font-semibold leading-none text-blush-500">#{result.queueNo}</p>
                    </div>
                  </div>
                  <div className="mt-5 grid grid-cols-3 gap-3 border-t border-eggplant-200/60 pt-5 text-center">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-eggplant-500/70">Ahead of you</p>
                      <p className="mt-1 font-display text-xl font-semibold">{result.ahead}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-eggplant-500/70">Est. wait</p>
                      <p className="mt-1 font-display text-xl font-semibold">~{result.estWait} min</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-eggplant-500/70">Room</p>
                      <p className="mt-1 font-display text-xl font-semibold">{result.room.split(" ").slice(-1)}</p>
                    </div>
                  </div>
                  {/* progress meter */}
                  <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-eggplant-50">
                    <motion.div
                      initial={{ width: "4%" }}
                      animate={{ width: "38%" }}
                      transition={{ delay: 0.8, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-eggplant-600 to-beige-100"
                    />
                  </div>
                </motion.div>

                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Link href="/queue" className="btn-primary">Watch the live board</Link>
                  <button onClick={reset} className="btn-ghost">
                    Check in another visit
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ---------------- side panel ---------------- */}
        <div className="order-2 space-y-8">
          <div className="img-arch relative aspect-[4/4.4] overflow-hidden shadow-soft ring-1 ring-eggplant-200/70">
            <Image
              src="/images/stethoscope-desk.jpg"
              alt="A stethoscope and tablet ready for the next patient"
              fill
              sizes="(max-width: 1024px) 90vw, 480px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-eggplant-950/55 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 rounded-sm border border-eggplant-200/70 bg-eggplant-950/70 px-4 py-3.5 backdrop-blur-md">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-beige-200/70">Average check-in time</p>
              <p className="mt-1 font-display text-2xl font-semibold text-beige-50">38 seconds</p>
            </div>
          </div>

          <ol className="card-plum space-y-6 p-7">
            {STAGES.map((s, i) => (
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
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-eggplant-300">Reminders</p>
            <ul className="mt-3 space-y-2">
              {["A nudge 24 hours before your visit.", "Another 90 minutes before.", "Miss it? The slot returns to the pool."].map((t) => (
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
