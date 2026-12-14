"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import Reveal, { staggerParent, staggerChild } from "@/components/Reveal";

/* The concept, as short manual instructions — verify yourself, receive a
   token number, come to the hospital, check in, wait for your turn. */
const STEPS = [
  {
    n: "01",
    href: "/book",
    icon: (
      <>
        <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
        <path d="M7 12h10" />
      </>
    ),
    title: "Verify who you are",
    text: "Scan your Emirates ID, use UAE Pass, or enter your phone number.",
    cta: "Start here",
    card: "bg-eggplant-50 border-eggplant-200/80",
    iconTint: "bg-eggplant-600 text-beige-50",
  },
  {
    n: "02",
    href: "/queue",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 11h18" />
      </>
    ),
    title: "Get your token number",
    text: "The app sends it to you right after — this token is your place in the queue.",
    cta: "See tokens",
    card: "bg-white border-eggplant-200/80",
    iconTint: "bg-eggplant-800 text-beige-100",
  },
  {
    n: "03",
    href: "/book",
    icon: (
      <>
        <path d="M3 21h18" />
        <path d="M5 21V7l7-4 7 4v14" />
        <path d="M9 21v-6h6v6" />
      </>
    ),
    title: "Come to the hospital",
    text: "Arrive at your appointment time — the visit is already prepared.",
    cta: "Book a time",
    card: "bg-blush-100 border-blush-200/70",
    iconTint: "bg-blush-500 text-beige-50",
  },
  {
    n: "04",
    href: "/checkin",
    icon: (
      <>
        <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
        <path d="M7 12h10" />
        <path d="M12 9v6" />
      </>
    ),
    title: "Check yourself in",
    text: "Tap “I’ve arrived” and scan your Emirates ID with the camera.",
    cta: "Open check-in",
    card: "bg-eggplant-900 text-beige-200 border-eggplant-800",
    iconTint: "bg-blush-300 text-eggplant-900",
    dark: true,
  },
  {
    n: "05",
    href: "/queue",
    icon: (
      <>
        <path d="M3 12h4l2-6 3 12 2.5-8 1.5 2h5" />
      </>
    ),
    title: "Wait for your turn",
    text: "Take a seat and watch the board — your token is called live.",
    cta: "Watch the board",
    card: "bg-beige-200 text-eggplant-700 border-beige-300/80",
    iconTint: "bg-eggplant-500 text-beige-50",
  },
];

export default function HowToUse() {
  return (
    <section className="relative overflow-hidden py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">How it works</p>
              <h2 className="mt-4 font-display text-[clamp(1.9rem,3.4vw,2.8rem)] font-light leading-[1.08] text-balance text-eggplant-700">
                Verify once.{" "}
                <em className="italic text-eggplant-600">Then just your token.</em>
              </h2>
            </div>
            <p className="max-w-sm text-[13.5px] leading-relaxed text-eggplant-400">
              What to do, in five short steps — every step opens the real page.
            </p>
          </div>
        </Reveal>

        {/* connector line (desktop) */}
        <div className="relative mt-12 hidden lg:block">
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-0 right-0 top-[26px] h-px origin-left bg-gradient-to-r from-eggplant-600/60 via-eggplant-300/60 to-eggplant-200/30"
          />
          <motion.ol
            variants={staggerParent}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-60px" }}
            className="relative grid gap-5 lg:grid-cols-5"
          >
            {STEPS.map((s) => (
              <motion.li key={s.n} variants={staggerChild} className="h-full">
                <Link
                  href={s.href}
                  className={`group flex h-full flex-col rounded-md border ${s.card} p-6 shadow-card backdrop-blur-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-card-hover`}
                >
                  <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-beige-100 font-mono text-[12px] font-medium tracking-widest text-eggplant-500 ring-1 ring-eggplant-200/80 transition-colors duration-300 group-hover:bg-beige-200">
                    {s.n}
                  </span>
                  <span className={`mt-5 flex h-10 w-10 items-center justify-center rounded-sm ${s.iconTint}`}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      {s.icon}
                    </svg>
                  </span>
                  <span className="mt-4 block font-display text-[1.3rem] font-semibold">
                    {s.title}
                  </span>
                  <span className="mt-2 block text-[12.5px] leading-relaxed opacity-80">
                    {s.text}
                  </span>
                  <span
                    className={`mt-auto inline-flex items-center gap-1.5 pt-5 font-mono text-[11px] uppercase tracking-[0.07em] transition-colors ${
                      s.dark ? "text-blush-200 group-hover:text-beige-100" : "text-eggplant-600 group-hover:text-eggplant-700"
                    }`}
                  >
                    {s.cta}
                    <svg className="transition-transform duration-300 group-hover:translate-x-1" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </span>
                </Link>
              </motion.li>
            ))}
          </motion.ol>
        </div>

        {/* mobile / tablet stack */}
        <motion.ol
          variants={staggerParent}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-40px" }}
          className="relative mt-10 space-y-5 lg:hidden"
        >
          {STEPS.map((s) => (
            <motion.li key={s.n} variants={staggerChild}>
              <Link
                href={s.href}
                className={`group flex items-center gap-5 rounded-md border ${s.card} p-5 shadow-card backdrop-blur-sm transition-all duration-300 active:scale-[0.99]`}
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-beige-100 font-mono text-[12px] font-medium tracking-widest text-eggplant-500 ring-1 ring-eggplant-200/80">
                  {s.n}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[1.15rem] font-semibold">{s.title}</span>
                  <span className="mt-1 block text-[12.5px] leading-relaxed opacity-80">{s.text}</span>
                  <span className={`mt-2 inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.07em] ${
                    s.dark ? "text-blush-200" : "text-eggplant-600"
                  }`}>
                    {s.cta}
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </span>
                </span>
                <span className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-sm ${s.iconTint} sm:flex`}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    {s.icon}
                  </svg>
                </span>
              </Link>
            </motion.li>
          ))}
        </motion.ol>
      </div>
    </section>
  );
}
