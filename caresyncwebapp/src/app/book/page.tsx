"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import PageHero from "@/components/PageHero";
import Footer from "@/components/Footer";
import { DOCTORS, TIME_SLOTS, VISIT_REASONS, slotTaken, DEMO_INSURER } from "@/lib/data";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function fmtEID(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 15);
  let out = d.slice(0, 3);
  if (d.length > 3) out += "-" + d.slice(3, 7);
  if (d.length > 7) out += "-" + d.slice(7, 14);
  if (d.length > 14) out += "-" + d.slice(14);
  return out;
}

function fmtPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 10);
  if (d.startsWith("05")) {
    return d.length > 3 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`.trim() : d;
  }
  return d;
}

const STEP_LABELS = ["Your details", "Choose doctor", "Date & time", "Confirm"];

function next7Days() {
  const days: { iso: string; dow: string; dom: number; month: string }[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push({
      iso: d.toISOString().slice(0, 10),
      dow: i === 0 ? "Today" : new Intl.DateTimeFormat("en", { weekday: "short" }).format(d),
      dom: d.getDate(),
      month: new Intl.DateTimeFormat("en", { month: "short" }).format(d),
    });
  }
  return days;
}

/* ------------------------------------------------------------------ */
/* page                                                                */
/* ------------------------------------------------------------------ */

type Form = {
  name: string;
  phone: string;
  emiratesId: string;
  dob: string;
  gender: string;
  email: string;
};

export default function BookPage() {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);

  const [form, setForm] = useState<Form>({
    name: "",
    phone: "",
    emiratesId: "",
    dob: "",
    gender: "",
    email: "",
  });
  const [doctorId, setDoctorId] = useState("");
  const [dateIdx, setDateIdx] = useState(0);
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [insCovered, setInsCovered] = useState(true);
  const [policyNo, setPolicyNo] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<null | {
    ref: string;
    doctorName: string;
    doctorPhoto: string;
    room: string;
    date: string;
    time: string;
    reason: string;
    estWait: number;
  }>(null);

  const days = useMemo(next7Days, []);
  const doctor = DOCTORS.find((d) => d.id === doctorId);

  function set<K extends keyof Form>(k: K, v: Form[K]) {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  }

  function validateStep0() {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 3) e.name = "Please enter your full legal name as on your Emirates ID.";
    if (form.phone.replace(/\D/g, "").length < 10) e.phone = "Enter a valid UAE mobile, e.g. 050 123 4567.";
    if (form.emiratesId.replace(/\D/g, "").length !== 15) e.emiratesId = "Emirates ID has 15 digits — 784-XXXX-XXXXXXX-X.";
    if (!form.dob) e.dob = "Please add your date of birth.";
    if (!form.gender) e.gender = "Please select a gender.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function go(n: number) {
    setDir(n > step ? 1 : -1);
    setStep(n);
    window.scrollTo({ top: 220, behavior: "smooth" });
  }

  async function submit() {
    if (!doctor || !time) return;
    setSubmitting(true);
    setErrors({});
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          phone: form.phone.replace(/\s/g, ""),
          doctorId,
          date: days[dateIdx].iso,
          time,
          reason,
          insurance:
            insCovered && policyNo
              ? {
                  providerId: DEMO_INSURER.id,
                  providerName: DEMO_INSURER.name,
                  policyNo,
                }
              : null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.fields) setErrors(data.fields);
        return;
      }
      setResult(data.booking);
      window.scrollTo({ top: 120, behavior: "smooth" });
    } catch {
      setErrors({ submit: "Network hiccup — please try again." });
    } finally {
      setSubmitting(false);
    }
  }

  const slideX = 46 * dir;

  /* ---------------- confirmation ---------------- */
  if (result) {
    return (
      <div className="min-h-screen px-5 pb-24 pt-36 sm:px-8 lg:pt-44">
        <div className="mx-auto max-w-2xl">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, filter: "blur(8px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="card-plum overflow-hidden p-8 sm:p-10"
          >
            {/* animated check */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 14, delay: 0.2 }}
              className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-eggplant-600 text-beige-50"
            >
              <span className="absolute inset-0 animate-pulse-ring rounded-full border-2 border-eggplant-300/60" />
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12.5l5 5L20 6.5" pathLength={1} className="check-draw" />
              </svg>
            </motion.div>

            <h1 className="mt-8 text-center font-display text-[2.2rem] font-semibold text-eggplant-800">
              You&rsquo;re booked, <em className="text-eggplant-600">{form.name.split(" ")[0]}.</em>
            </h1>
            <p className="mt-2 text-center text-[14px] text-eggplant-400">
              A reminder is on its way to {form.phone}. Arrive 10 minutes early — check in with one tap.
            </p>

            {/* booking card */}
            <div
              className="ticket-notch mt-9 overflow-hidden rounded-md border border-eggplant-200/80 bg-white p-7 text-eggplant-600 shadow-card"
              style={{ ["--notch" as string]: "#F2EBE2" }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-eggplant-500/70">
                    Booking reference
                  </p>
                  <p className="font-display text-3xl font-semibold tracking-wide">{result.ref}</p>
                </div>
                <div className="relative h-16 w-16">
                  <svg viewBox="0 0 60 60" className="h-full w-full">
                    {Array.from({ length: 36 }).map((_, i) => {
                      const x = 6 + (i % 6) * 9;
                      const y = 6 + Math.floor(i / 6) * 9;
                      const on = (i * 7 + result.ref.charCodeAt(i % 4)) % 3 !== 0;
                      return (
                        <rect
                          key={i}
                          x={x}
                          y={y}
                          width={on ? 5 : 3}
                          height={on ? 5 : 3}
                          rx="1"
                          fill={on ? "#E4DAE1" : "#AE9AA8"}
                          opacity={on ? 0.95 : 0.4}
                        />
                      );
                    })}
                    <rect x="2" y="2" width="56" height="56" rx="6" fill="none" stroke="#E4DAE1" strokeWidth="1.4" opacity="0.7" />
                  </svg>
                </div>
              </div>
              <div className="mt-6 grid gap-4 border-t border-eggplant-200/60 pt-6 sm:grid-cols-3">
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-eggplant-500/70">Doctor</p>
                  <p className="mt-1 text-[14px] font-semibold">{result.doctorName}</p>
                  <p className="text-[12px] text-eggplant-500/80">{result.room}</p>
                </div>
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-eggplant-500/70">When</p>
                  <p className="mt-1 text-[14px] font-semibold">
                    {new Date(result.date + "T00:00").toLocaleDateString("en", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </p>
                  <p className="text-[12px] text-eggplant-500/80">{result.time} · arrive 10 min early</p>
                </div>
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-eggplant-500/70">Visit</p>
                  <p className="mt-1 text-[14px] font-semibold">{result.reason}</p>
                  <p className="text-[12px] text-eggplant-500/80">~{result.estWait} min total visit*</p>
                </div>
              </div>
            </div>
            <p className="mt-4 text-[11px] text-eggplant-500">*Illustrative estimate for the demo queue engine.</p>

            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Link href="/checkin" className="btn-primary">Check in when you arrive</Link>
              <Link href="/queue" className="btn-ghost">Watch the live queue</Link>
              <button
                onClick={() => {
                  setResult(null);
                  setStep(0);
                  setDoctorId("");
                  setTime("");
                  setReason("");
                }}
                className="btn-ghost !px-5"
              >
                Book another
              </button>
            </div>
          </motion.div>
        </div>
        <Footer />
      </div>
    );
  }

  /* ---------------- wizard ---------------- */
  return (
    <div className="min-h-screen pb-24">
      <PageHero
        eyebrow="Book an appointment"
        title="Two minutes from now,"
        accent="you'll have a doctor."
      >
        <ul className="mt-7 max-w-xl space-y-2.5">
          {[
            "All we need: your phone number + Emirates ID.",
            "Pick the doctor you actually want to see.",
            "Choose a day and time — the token is sent after you book.",
          ].map((t) => (
            <li key={t} className="flex items-start gap-3 text-[15px] leading-[1.7] text-eggplant-500">
              <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-eggplant-600" />
              {t}
            </li>
          ))}
        </ul>
      </PageHero>

      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        {/* progress */}
        <div className="sticky top-[100px] z-30 mb-10 rounded-md border border-eggplant-200/70 bg-white/90 px-5 py-4 shadow-card backdrop-blur-lg sm:px-7">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              {STEP_LABELS.map((label, i) => {
                const active = i === step;
                const done = i < step;
                return (
                  <div key={label} className="flex min-w-0 items-center gap-2 sm:gap-3">
                    <button
                      onClick={() => i < step && go(i)}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12.5px] font-bold transition-all duration-300 ${
                        active
                          ? "bg-eggplant-600 text-beige-50 shadow-glow"
                          : done
                          ? "bg-eggplant-600/25 text-eggplant-700"
                          : "bg-eggplant-200/70 text-eggplant-500"
                      }`}
                    >
                      {done ? (
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                      ) : (
                        i + 1
                      )}
                    </button>
                    <span className={`hidden truncate text-[12.5px] font-semibold sm:block ${active ? "text-eggplant-600" : "text-eggplant-400"}`}>
                      {label}
                    </span>
                    {i < STEP_LABELS.length - 1 && <span className="mx-1 hidden h-[2px] w-6 bg-eggplant-200 sm:block" />}
                  </div>
                );
              })}
            </div>
            <span className="shrink-0 font-mono text-[10.5px] font-normal uppercase tracking-[0.07em] text-eggplant-500">
              Step {step + 1}/4
            </span>
          </div>
          {/* progress spine */}
          <div className="mt-4 h-1 overflow-hidden rounded-full bg-eggplant-100">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-eggplant-600 to-eggplant-400"
              animate={{ width: `${((step + 1) / 4) * 100}%` }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>

        {/* steps */}
        <div className="relative">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: slideX, filter: "blur(6px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, x: -slideX, filter: "blur(6px)" }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="card-plum p-7 sm:p-10"
            >
              {/* ---------------- STEP 0: patient details ---------------- */}
              {step === 0 && (
                <div>
                  <h2 className="font-display text-[1.7rem] font-semibold text-eggplant-800">Your details</h2>
                  <p className="mt-1 text-[13.5px] text-eggplant-400">
                    As they appear on your Emirates ID — this is how the hospital verifies you.
                  </p>

                  <div className="mt-8 grid gap-6 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="field-label" htmlFor="name">Full legal name</label>
                      <input
                        id="name"
                        className={`field-input ${errors.name ? "field-input-error" : ""}`}
                        placeholder="e.g. Mariam Khalifa Al Suwaidi"
                        value={form.name}
                        onChange={(e) => set("name", e.target.value)}
                      />
                      {errors.name && <p className="mt-1.5 text-[12px] font-medium text-blush-600">{errors.name}</p>}
                    </div>

                    <div>
                      <label className="field-label" htmlFor="phone">UAE mobile number</label>
                      <input
                        id="phone"
                        inputMode="tel"
                        className={`field-input ${errors.phone ? "field-input-error" : ""}`}
                        placeholder="050 123 4567"
                        value={form.phone}
                        onChange={(e) => set("phone", fmtPhone(e.target.value))}
                      />
                      {errors.phone && <p className="mt-1.5 text-[12px] font-medium text-blush-600">{errors.phone}</p>}
                    </div>

                    <div>
                      <label className="field-label" htmlFor="eid">Emirates ID number</label>
                      <input
                        id="eid"
                        inputMode="numeric"
                        className={`field-input font-mono tracking-wide ${errors.emiratesId ? "field-input-error" : ""}`}
                        placeholder="784-1990-1234567-1"
                        value={form.emiratesId}
                        onChange={(e) => set("emiratesId", fmtEID(e.target.value))}
                      />
                      {errors.emiratesId ? (
                        <p className="mt-1.5 text-[12px] font-medium text-blush-600">{errors.emiratesId}</p>
                      ) : (
                        <p className="mt-1.5 text-[12px] text-eggplant-500">15 digits, front of your Emirates ID card.</p>
                      )}
                    </div>

                    <div>
                      <label className="field-label" htmlFor="dob">Date of birth</label>
                      <input
                        id="dob"
                        type="date"
                        className={`field-input ${errors.dob ? "field-input-error" : ""}`}
                        value={form.dob}
                        onChange={(e) => set("dob", e.target.value)}
                      />
                      {errors.dob && <p className="mt-1.5 text-[12px] font-medium text-blush-600">{errors.dob}</p>}
                    </div>

                    <div>
                      <span className="field-label">Gender</span>
                      <div className="grid grid-cols-2 gap-2">
                        {["Female", "Male"].map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => set("gender", g)}
                            className={`rounded-sm border px-4 py-3 text-[14px] font-semibold transition-all duration-300 ${
                              form.gender === g
                                ? "border-eggplant-600 bg-eggplant-600 text-beige-50 shadow-glow"
                                : "border-eggplant-200/80 bg-white/80 text-eggplant-500 hover:border-eggplant-300/60"
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                      {errors.gender && <p className="mt-1.5 text-[12px] font-medium text-blush-600">{errors.gender}</p>}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="field-label" htmlFor="email">
                        Email <span className="normal-case tracking-normal text-eggplant-300">(optional — for reminders)</span>
                      </label>
                      <input
                        id="email"
                        type="email"
                        className="field-input"
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={(e) => set("email", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- STEP 1: doctor ---------------- */}
              {step === 1 && (
                <div>
                  <h2 className="font-display text-[1.7rem] font-semibold text-eggplant-800">Choose your doctor</h2>
                  <p className="mt-1 text-[13.5px] text-eggplant-400">
                    Live availability from the queue engine — pick the specialist that fits your day.
                  </p>

                  <div className="mt-8 grid gap-5 md:grid-cols-2">
                    {DOCTORS.map((d) => {
                      const active = doctorId === d.id;
                      return (
                        <motion.button
                          key={d.id}
                          whileHover={{ y: -5 }}
                          whileTap={{ scale: 0.985 }}
                          onClick={() => setDoctorId(d.id)}
                          className={`group relative overflow-hidden rounded-md border p-5 text-left transition-all duration-300 ${
                            active
                              ? "border-eggplant-600 bg-white shadow-card-hover ring-2 ring-eggplant-600/25"
                              : "border-eggplant-200/70 bg-white/75 hover:border-eggplant-200"
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <span className="relative h-[74px] w-[74px] shrink-0 overflow-hidden rounded-sm">
                              <Image src={d.photo} alt={d.name} fill sizes="120px" className="object-cover" />
                              {active && (
                                <motion.span
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  className="absolute inset-0 flex items-end justify-end bg-eggplant-950/45 p-1.5"
                                >
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F2EBE2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                </motion.span>
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-display text-[1.15rem] font-semibold text-eggplant-800">{d.name}</p>
                              <p className="mt-0.5 text-[12.5px] font-semibold text-eggplant-400">{d.title}</p>
                              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-eggplant-400/90">
                                <span className="flex items-center gap-1">
                                  <svg width="11" height="11" viewBox="0 0 24 24" fill="#614051"><path d="M12 2l2.9 6.26 6.6.6-5 4.4 1.5 6.5L12 16.9 5.9 19.8l1.5-6.5-5-4.4 6.6-.6z" /></svg>
                                  {d.rating} ({d.reviews})
                                </span>
                                <span className="flex items-center gap-1">
                                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#948E86" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                                  {d.experience} yrs
                                </span>
                                <span className="rounded-full bg-eggplant-200/70 px-2 py-0.5 font-semibold text-eggplant-500">{d.nextSlot}</span>
                              </div>
                            </div>
                          </div>
                          <div className="mt-4 flex items-center justify-between border-t border-eggplant-200/70 pt-3.5 text-[11.5px]">
                            <span className="truncate text-eggplant-400">{d.languages.join(" · ")}</span>
                            <span className="font-semibold text-eggplant-500">AED {d.fee}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ---------------- STEP 2: date & time ---------------- */}
              {step === 2 && (
                <div>
                  <h2 className="font-display text-[1.7rem] font-semibold text-eggplant-800">Pick your moment</h2>
                  <p className="mt-1 text-[13.5px] text-eggplant-400">
                    With {doctor?.name} · {doctor?.specialty}. Slots update live as other patients book.
                  </p>

                  <p className="mt-8 field-label">Day</p>
                  <div className="grid grid-cols-7 gap-2 sm:gap-3">
                    {days.map((d, i) => {
                      const active = dateIdx === i;
                      return (
                        <button
                          key={d.iso}
                          onClick={() => {
                            setDateIdx(i);
                            setTime("");
                          }}
                          className={`rounded-sm border px-1 py-3 text-center transition-all duration-300 ${
                            active
                              ? "border-eggplant-600 bg-eggplant-600 text-beige-50 shadow-glow"
                              : "border-eggplant-200/80 bg-white/80 text-eggplant-500 hover:border-eggplant-300/60"
                          }`}
                        >
                          <span className="block text-[10.5px] font-bold uppercase tracking-wide opacity-80">{d.dow}</span>
                          <span className="mt-1 block font-display text-[1.35rem] font-semibold leading-none">{d.dom}</span>
                          <span className="mt-1 block text-[9.5px] font-semibold uppercase opacity-60">{d.month}</span>
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-8 field-label">Available times</p>
                  <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 lg:grid-cols-8">
                    {TIME_SLOTS.map((s) => {
                      const taken = slotTaken(doctorId, days[dateIdx].iso, s);
                      const active = time === s;
                      return (
                        <button
                          key={s}
                          disabled={taken}
                          onClick={() => setTime(s)}
                          className={`overflow-hidden rounded-sm border py-2.5 text-[13px] font-semibold transition-all duration-300 ${
                            taken
                              ? "cursor-not-allowed border-eggplant-100 bg-eggplant-50 text-eggplant-300 line-through"
                              : active
                              ? "border-eggplant-600 bg-eggplant-600 text-beige-50 shadow-glow"
                              : "border-eggplant-200/80 bg-white/80 text-eggplant-600 hover:border-eggplant-300/60"
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-4 text-[12px] text-eggplant-500">
                    Struck-through slots were already taken — that&rsquo;s the queue working in your favour.
                  </p>
                </div>
              )}

              {/* ---------------- STEP 3: confirm ---------------- */}
              {step === 3 && (
                <div>
                  <h2 className="font-display text-[1.7rem] font-semibold text-eggplant-800">Almost there</h2>
                  <p className="mt-1 text-[13.5px] text-eggplant-400">
                    A reason for the visit helps your doctor prepare — and speeds up insurance review.
                  </p>

                  <p className="mt-8 field-label">Reason for visit</p>
                  <div className="flex flex-wrap gap-2.5">
                    {VISIT_REASONS.map((r) => (
                      <button
                        key={r}
                        onClick={() => setReason(r)}
                        className={`rounded-full border px-4 py-2 text-[13px] font-semibold transition-all duration-300 ${
                          reason === r
                            ? "border-eggplant-600 bg-eggplant-600 text-beige-50"
                            : "border-eggplant-200/80 bg-white/80 text-eggplant-500 hover:border-eggplant-300/60"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  {errors.reason && <p className="mt-2 text-[12px] font-medium text-blush-600">{errors.reason}</p>}

                  {/* insurance toggle */}
                  <p className="mt-9 field-label">Insurance</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      { on: true, t: "Yes — pre-approve my visit", s: "We'll ask our CareShield demo insurer to authorise this visit in advance." },
                      { on: false, t: "No — self-pay", s: "You can always add insurance later, or at the counter." },
                    ].map((opt) => (
                      <button
                        key={String(opt.on)}
                        onClick={() => {
                          setInsCovered(opt.on);
                          if (!opt.on) {
                            setPolicyNo("");
                          }
                        }}
                        className={`rounded-sm border p-4 text-left transition-all duration-300 ${
                          insCovered === opt.on
                            ? "border-eggplant-600 bg-white shadow-card"
                            : "border-eggplant-200/80 bg-white/75 hover:border-eggplant-300/60"
                        }`}
                      >
                        <p className="text-[14px] font-bold text-eggplant-700">{opt.t}</p>
                        <p className="mt-1 text-[12px] leading-relaxed text-eggplant-400">{opt.s}</p>
                      </button>
                    ))}
                  </div>

                  <AnimatePresence>
                    {insCovered && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.4 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-5 grid gap-5 sm:grid-cols-2">
                          <div>
                            <label className="field-label" htmlFor="policy">Policy / member number</label>
                            <input
                              id="policy"
                              className="field-input font-mono"
                              placeholder="e.g. CSH-8820-4471"
                              value={policyNo}
                              onChange={(e) => setPolicyNo(e.target.value)}
                            />
                          </div>
                          <div className="flex items-end">
                            <p className="pb-3 text-[12.5px] leading-relaxed text-eggplant-500">
                              Requests go to <strong className="font-semibold text-eggplant-700">{DEMO_INSURER.name}</strong> — our own dummy insurance app. No real insurer is contacted.
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* review */}
                  <div className="mt-9 rounded-md border border-eggplant-200/70 bg-blush-grad p-6">
                    <p className="field-label">Review your booking</p>
                    <dl className="mt-4 grid gap-x-10 gap-y-4 sm:grid-cols-2">
                      {[
                        ["Patient", form.name],
                        ["Phone", form.phone],
                        ["Emirates ID", form.emiratesId],
                        ["Doctor", doctor ? `${doctor.name} · ${doctor.specialty}` : "—"],
                        ["When", `${days[dateIdx].dow} ${days[dateIdx].dom} ${days[dateIdx].month} · ${time}`],
                        ["Reason", reason || "—"],
                        [
                          "Insurance",
                          insCovered && policyNo
                            ? `${DEMO_INSURER.name} · ${policyNo}`
                            : insCovered
                            ? "Add policy number"
                            : "Self-pay",
                        ],
                        ["Fee", doctor ? `AED ${doctor.fee}` : "—"],
                      ].map(([k, v]) => (
                        <div key={k as string} className="flex items-baseline justify-between gap-4 border-b border-eggplant-200/7060 pb-2.5">
                          <dt className="text-[11px] font-bold uppercase tracking-[0.16em] text-eggplant-300">{k}</dt>
                          <dd className="truncate text-right text-[13.5px] font-semibold text-eggplant-700">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  {errors.submit && (
                    <p className="mt-4 rounded-sm bg-blush-600/10 px-4 py-3 text-[13px] font-semibold text-blush-600">{errors.submit}</p>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* nav buttons */}
        <div className="mt-8 flex items-center justify-between gap-4">
          <button onClick={() => go(Math.max(0, step - 1))} disabled={step === 0} className="btn-ghost !px-6 disabled:invisible">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            Back
          </button>

          {step < 3 ? (
            <button
              onClick={() => {
                if (step === 0 && !validateStep0()) return;
                if (step === 1 && !doctorId) return setErrors({ doctorId: "Choose a doctor to continue." });
                if (step === 2 && !time) return setErrors({ time: "Pick a time slot to continue." });
                setErrors({});
                go(step + 1);
              }}
              className="btn-primary"
            >
              Continue
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          ) : (
            <button onClick={submit} disabled={submitting || !reason} className="btn-primary disabled:opacity-60">
              {submitting ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
                    <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  Confirming…
                </>
              ) : (
                <>Confirm booking</>
              )}
            </button>
          )}
        </div>

        {/* step-level inline errors */}
        {(errors.doctorId || errors.time) && (
          <p className="mt-4 text-center text-[13px] font-semibold text-blush-600">{errors.doctorId || errors.time}</p>
        )}
      </div>
      <Footer />
    </div>
  );
}
