"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import Reveal from "@/components/Reveal";
import Counter from "@/components/Counter";
import EcgLine from "@/components/EcgLine";

export default function VisionBand() {
  return (
    <section className="relative overflow-hidden bg-plum-grad py-24 text-beige-100 sm:py-32">
      {/* decorative rings & orbs */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -right-32 top-10 h-[420px] w-[420px] rounded-full border border-beige-100/10" />
        <div className="absolute -right-24 top-24 h-[300px] w-[300px] rounded-full border border-beige-100/10" />
        <div className="absolute -left-32 bottom-0 h-[460px] w-[460px] rounded-full bg-eggplant-600/25 blur-[110px]" />
        <div className="absolute right-1/4 top-1/3 h-[220px] w-[220px] rounded-full bg-blush-300/10 blur-[90px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-24">
          {/* vision text */}
          <div>
            <Reveal>
              <p className="eyebrow eyebrow-light">Our vision</p>
            </Reveal>
            <Reveal delay={0.08}>
              <h2 className="mt-5 font-display text-[clamp(1.9rem,3.6vw,3.1rem)] font-light leading-[1.1] text-balance text-beige-50">
                A smarter, more organised,{" "}
                <em className="italic text-blush-200">patient-friendly</em>{" "}
                healthcare experience.
              </h2>
            </Reveal>
            <Reveal delay={0.16}>
              <ul className="mt-8 max-w-xl space-y-4 border-l-2 border-blush-300/50 pl-6 sm:pl-8">
                {[
                  "Technology handles the waiting and the paperwork — not the care.",
                  "Token counters become optional, not essential.",
                  "Patients arrive to find their visit already prepared.",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-3 text-[15px] leading-[1.7] text-beige-200/85">
                    <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-blush-300" />
                    {t}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.22}>
              <div className="mt-10 flex flex-wrap items-center gap-5">
                <Link href="/book" className="btn-outline-light">
                  Start a visit
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </Link>
                <Link href="/queue" className="link-arrow link-arrow-light">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-beige-100/70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-beige-100" />
                  </span>
                  Watch it live
                  <svg className="arrow" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M8 7h9v9" /></svg>
                </Link>
              </div>
            </Reveal>
          </div>

          {/* the promise — pull quote panel */}
          <Reveal delay={0.12} direction="left">
            <figure className="relative h-full rounded-md border border-beige-100/15 bg-eggplant-950/40 p-8 backdrop-blur-sm sm:p-10">
              <span aria-hidden className="absolute left-7 top-4 select-none font-display text-[5rem] font-light leading-none text-blush-300/40 sm:left-9">
                &ldquo;
              </span>
              <blockquote className="relative mt-8">
                <p className="font-display text-[clamp(1.45rem,2.6vw,2rem)] font-light leading-[1.35] text-balance text-beige-50">
                  Ultimately, we want patients to{" "}
                  <em className="italic text-blush-200">spend less time waiting</em>{" "}
                  and more time receiving the{" "}
                  <em className="italic text-blush-200">medical care they need.</em>
                </p>
                <footer className="mt-6 font-mono text-[10.5px] uppercase tracking-[0.18em] text-beige-200/60">
                  — The CareSync concept brief
                </footer>
              </blockquote>

              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-beige-100/15 pt-8 sm:gap-6">
                {[
                  { v: 68, s: "%", label: "less waiting" },
                  { v: 24, s: " h", label: "first reminder" },
                  { v: 90, s: " min", label: "final nudge" },
                ].map((m) => (
                  <div key={m.label}>
                    <p className="font-display text-[2.1rem] font-light leading-none text-beige-50">
                      <Counter to={m.v} suffix={m.s} />
                    </p>
                    <p className="mt-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-beige-200/60">
                      {m.label}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[10.5px] italic text-beige-200/50">
                Illustrative pilot targets.
              </p>
            </figure>
          </Reveal>
        </div>

        {/* ECG sweep in blush on the dark band */}
        <Reveal delay={0.1} className="mt-16">
          <EcgLine color="#C29CAE" height={34} className="opacity-70" />
        </Reveal>
      </div>
    </section>
  );
}
