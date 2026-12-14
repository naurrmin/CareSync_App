"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import EcgLine from "@/components/EcgLine";
import Counter from "@/components/Counter";

/* function.ai hero narrative arc — "Before today … now, there is …" */
const HEADLINE = [
  { text: "Before today,", italic: false },
  { text: "the hospital kept you", italic: false },
  { text: "waiting.", italic: true },
];

/* Rotating word ticker — function.ai's "for your body / your mind / doctors…" */
const ROTATE = [
  "your family",
  "your doctor",
  "the front desk",
  "every patient",
  "Dubai",
];

/* The intro — short and point-wise, in the app's own voice */
const INTRO_LEDE = (
  <>
    A smart hospital appointment &amp; queue webapp — book, check in, get your
    token, skip the crowd.
  </>
);

const INTRO_POINTS = [
  <>One-time check-in with your <em className="font-display italic text-eggplant-600">Emirates ID, UAE Pass or phone number</em>.</>,
  <>Your personal <em className="font-display italic text-eggplant-600">token number</em> is sent to you.</>,
  <>Come to the hospital — everything else is done in the app.</>,
];

/* Patient launchpad — the doors of the webapp */
const LAUNCH = [
  {
    href: "/book",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 11h18" />
      </>
    ),
    tint: "bg-eggplant-600 text-beige-50",
    title: "Book a visit",
    sub: "Phone + Emirates ID · pick your doctor",
  },
  {
    href: "/checkin",
    icon: (
      <>
        <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
        <path d="M7 12h10" />
      </>
    ),
    tint: "bg-eggplant-800 text-beige-100",
    title: "I've arrived — check me in",
    sub: "Mark present · scan your Emirates ID",
  },
  {
    href: "/scan",
    icon: (
      <>
        <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
        <path d="M7 8.5h4M7 12h8M7 15.5h6" />
      </>
    ),
    tint: "bg-blush-500 text-beige-50",
    title: "Scan ID & face",
    sub: "Live camera · front, back, face",
  },
  {
    href: "/pharmacy",
    icon: (
      <g transform="rotate(45 12 12)">
        <rect x="9" y="4" width="6" height="16" rx="3" />
        <path d="M12 4v4" />
      </g>
    ),
    tint: "bg-eggplant-400 text-beige-50",
    title: "Pharmacy pickup",
    sub: "Regular meds ready · new ones ~10 min",
  },
  {
    href: "/queue",
    icon: (
      <>
        <path d="M3 12h4l2-6 3 12 2.5-8 1.5 2h5" />
      </>
    ),
    tint: "bg-eggplant-500 text-beige-50",
    title: "Live queue board",
    sub: "Now-serving tokens, in real time",
  },
];

const floatCard = {
  hidden: { opacity: 0, y: 34, scale: 0.94, filter: "blur(6px)" },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: { delay: 0.9 + i * 0.22, duration: 0.9, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

export default function AppHero() {
  const reduce = useReducedMotion();
  const [wordIdx, setWordIdx] = useState(0);

  /* rotating word */
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setWordIdx((i) => (i + 1) % ROTATE.length), 2600);
    return () => clearInterval(t);
  }, [reduce]);

  /* parallax on the image band */
  const { scrollY } = useScroll();
  const bandY = useTransform(scrollY, [0, 900], [0, 130]);
  const imgScale = useTransform(scrollY, [0, 900], [1.04, 1.16]);

  return (
    <section className="relative overflow-hidden pb-14 pt-32 sm:pt-36 lg:pt-40">
      {/* ambient orbs — eggplant & blush washes */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 top-16 h-[420px] w-[420px] rounded-full bg-eggplant-300/35 blur-[90px]" />
        <div className="absolute -right-24 top-44 h-[380px] w-[380px] rounded-full bg-blush-300/25 blur-[100px] animate-float-y-slow" />
        <div className="absolute bottom-24 left-1/3 h-[260px] w-[260px] rounded-full bg-eggplant-200/60 blur-[80px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        {/* ---------------- Eyebrow ---------------- */}
        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="eyebrow"
        >
          Patient portal · Smart queue platform
        </motion.p>

        {/* ---------------- Giant serif headline ---------------- */}
        <h1 className="mt-7 font-display text-[clamp(2.5rem,7vw,6.2rem)] font-light leading-[0.98] tracking-[-0.015em] text-eggplant-700">
          {HEADLINE.map((l, i) => (
            <span key={i} className="block overflow-hidden pb-[0.08em]">
              <motion.span
                className={`block text-balance ${l.italic ? "italic text-eggplant-600" : ""}`}
                initial={{ y: "110%", rotate: 2, opacity: 0 }}
                animate={{ y: "0%", rotate: 0, opacity: 1 }}
                transition={{ delay: 0.12 + i * 0.14, duration: 1, ease: [0.22, 1, 0.36, 1] }}
              >
                {l.text}
              </motion.span>
            </span>
          ))}
          <span className="block overflow-hidden pb-[0.08em]">
            <motion.span
              className="inline-block"
              initial={{ y: "110%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              transition={{ delay: 0.62, duration: 1, ease: [0.22, 1, 0.36, 1] }}
            >
              now, there is{"\u00A0"}
            </motion.span>
            <motion.span
              className="inline-block italic text-eggplant-700"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.0, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            >
              CareSync.
            </motion.span>
          </span>
        </h1>

        {/* ---------------- Long intro + patient launchpad ---------------- */}
        <div className="mt-10 grid items-start gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
          {/* long intro */}
          <motion.div
            initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ delay: 0.75, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-xl"
          >
            {INTRO_LEDE && (
              <p className="text-[16px] leading-[1.85] text-eggplant-500">
                {INTRO_LEDE}
              </p>
            )}

            <ul className="mt-5 space-y-2.5">
              {INTRO_POINTS.map((p, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.85 + i * 0.12, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="flex items-start gap-3 text-[14.5px] leading-relaxed text-eggplant-500"
                >
                  <span className="mt-[7px] flex h-1.5 w-1.5 shrink-0 rounded-full bg-eggplant-600" />
                  {p}
                </motion.li>
              ))}
            </ul>

            {/* rotating word ticker */}
            <div className="mt-8 flex items-center gap-3 font-mono text-[12px] uppercase tracking-[0.07em] text-eggplant-500">
              <span>Care that runs on time for</span>
              <span className="relative inline-flex h-[1.6em] min-w-[9.5em] overflow-hidden border-b border-eggplant-600/50">
                <motion.span
                  key={wordIdx}
                  initial={{ y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  exit={{ y: "-100%", opacity: 0 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex items-center font-mono text-[12px] uppercase tracking-[0.07em] text-eggplant-600"
                >
                  {ROTATE[wordIdx]}
                </motion.span>
              </span>
            </div>

            {/* CTAs */}
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <Link href="/book" className="btn-primary">
                Book an appointment
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </Link>
              <Link href="/queue" className="link-arrow">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-eggplant-500 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-eggplant-600" />
                </span>
                View the live queue
                <svg className="arrow" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M8 7h9v9" /></svg>
              </Link>
            </div>

            {/* mini stats */}
            <dl className="mt-12 grid max-w-xl grid-cols-3 gap-5 border-t border-eggplant-200/70 pt-7 sm:gap-6">
              {[
                { v: 68, s: "%", label: "less waiting" },
                { v: 5, s: "", label: "app tools live" },
                { v: 38, s: " s", label: "to check in" },
              ].map((m) => (
                <div key={m.label}>
                  <dt className="font-display text-[2.2rem] font-light leading-none text-eggplant-700 sm:text-[2.4rem]">
                    <Counter to={m.v} suffix={m.s} />
                  </dt>
                  <dd className="mt-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-eggplant-400 sm:text-[10px]">
                    {m.label}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[11px] text-eggplant-400">
              Illustrative pilot targets from the CareSync concept brief.
            </p>
          </motion.div>

          {/* ---------------- Patient launchpad — the webapp front door ---------------- */}
          <motion.aside
            initial={{ opacity: 0, y: 34, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ delay: 0.55, duration: 1, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Patient launchpad"
            className="relative rounded-md border border-eggplant-200/80 bg-white/85 p-6 shadow-card backdrop-blur-sm sm:p-8"
          >
            {/* header */}
            <div className="flex items-center justify-between gap-4">
              <p className="font-mono text-[11px] font-normal uppercase tracking-[0.18em] text-eggplant-500">
                Patient launchpad
              </p>
              <span className="fn-pill !px-3 !py-1.5">
                <span className="dot" />
                System live
              </span>
            </div>
            <div className="hairline-solid mt-5" />

            {/* rows */}
            <nav className="mt-1">
              {LAUNCH.map((r, i) => (
                <motion.div
                  key={r.href}
                  initial={{ opacity: 0, x: 22 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.85 + i * 0.14, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Link
                    href={r.href}
                    className="group -mx-3 flex items-center gap-4 border-b border-eggplant-200/60 px-3 py-5 transition-colors duration-300 last:border-b-0 hover:bg-eggplant-50/60 sm:-mx-4 sm:px-4"
                  >
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-sm ${r.tint} transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-3deg]`}
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        {r.icon}
                      </svg>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15.5px] font-bold text-eggplant-800">
                        {r.title}
                      </span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-eggplant-400">
                        {r.sub}
                      </span>
                    </span>
                    <svg
                      className="shrink-0 text-eggplant-400 transition-all duration-300 group-hover:translate-x-1.5 group-hover:text-eggplant-700"
                      width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                    >
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </Link>
                </motion.div>
              ))}
            </nav>

            {/* footer strip */}
            <div className="mt-6 flex flex-col gap-1 rounded-sm bg-eggplant-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-eggplant-400">
                CareSync Clinic
              </p>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-eggplant-400">
                Al Safa St · Dubai
              </p>
            </div>
          </motion.aside>
        </div>
      </div>

      {/* ---------------- Full-bleed image band + live panels ---------------- */}
      <div className="relative mx-auto mt-16 max-w-7xl px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.97, filter: "blur(10px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          transition={{ duration: 1.3, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-md ring-1 ring-eggplant-200/70"
        >
          <motion.div className="absolute inset-0" style={{ y: bandY, scale: reduce ? 1 : imgScale }}>
            <Image
              src="/images/hospital-hall.jpg"
              alt="A calm, modern hospital corridor in warm light"
              fill
              priority
              sizes="90vw"
              className="object-cover"
            />
          </motion.div>
          <div className="relative aspect-[4/3] min-h-[300px] w-full sm:aspect-[21/9] sm:min-h-[420px]">
            <div className="absolute inset-0 bg-gradient-to-t from-eggplant-950 via-eggplant-950/35 to-transparent" />

            {/* caption line */}
            <div className="absolute bottom-6 left-6 right-6 flex items-center gap-3 border-l-2 border-blush-400 bg-eggplant-950/75 px-5 py-3.5 backdrop-blur-md sm:left-8 sm:right-8">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-beige-100/80" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-beige-100" />
              </span>
              <p className="font-mono text-[11px] uppercase tracking-[0.07em] text-beige-100">
                Clinic is calm — 3 doctors consulting now
              </p>
            </div>

            {/* Floating panel: appointment confirmed */}
            <motion.div variants={floatCard} initial="hidden" animate="show" custom={0}
              className="absolute left-[4%] top-[12%] hidden w-[250px] border border-eggplant-200/70 bg-white/90 p-4 shadow-card backdrop-blur-md md:block">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-eggplant-600 text-beige-50">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.07em] text-eggplant-700">Appointment confirmed</p>
                  <p className="mt-0.5 text-[12.5px] text-eggplant-500">Dr. Hassan · 10:30 AM</p>
                </div>
              </div>
            </motion.div>

            {/* Floating panel: insurance approval */}
            <motion.div variants={floatCard} initial="hidden" animate="show" custom={1}
              className="absolute right-[4%] top-[26%] hidden w-[254px] border border-eggplant-200/70 bg-white/90 p-4 shadow-card backdrop-blur-md md:block">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-eggplant-500/60 text-eggplant-600">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/></svg>
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.07em] text-eggplant-700">Pre-approval granted</p>
                  <p className="mt-0.5 text-[12.5px] text-eggplant-500">CareShield · in 2 min 41 s</p>
                </div>
              </div>
            </motion.div>

            {/* Floating panel: queue token */}
            <motion.div variants={floatCard} initial="hidden" animate="show" custom={2}
              className="absolute bottom-[20%] left-1/2 hidden w-[248px] -translate-x-1/2 border border-eggplant-200/70 bg-white/90 p-4 shadow-card backdrop-blur-md md:block">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-eggplant-400">Now serving</p>
                  <p className="font-display text-[1.7rem] font-light text-eggplant-700">T-041</p>
                </div>
                <div className="relative flex h-11 w-11 items-center justify-center rounded-full border border-eggplant-300/70">
                  <span className="absolute inset-0 animate-pulse-ring rounded-full border border-blush-400/60" />
                  <span className="font-mono text-[10px] uppercase text-eggplant-700">You</span>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* ECG sweep */}
      <div className="relative mx-auto mt-14 max-w-7xl px-5 sm:px-8">
        <EcgLine color="#614051" height={38} />
      </div>
    </section>
  );
}
