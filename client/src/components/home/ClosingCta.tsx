"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import Reveal from "@/components/Reveal";
import EcgLine from "@/components/EcgLine";

export default function ClosingCta() {
  return (
    <section className="relative overflow-hidden py-20 sm:py-24">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 bottom-0 h-[300px] w-[300px] rounded-full bg-eggplant-200/50 blur-[90px]" />
        <div className="absolute -right-20 top-0 h-[260px] w-[260px] rounded-full bg-blush-200/40 blur-[80px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="rounded-md border border-eggplant-200/80 bg-white/70 px-7 py-12 text-center shadow-card backdrop-blur-sm sm:px-12 sm:py-16">
          <Reveal>
            <p className="eyebrow justify-center">Begin</p>
            <h2 className="mx-auto mt-5 max-w-2xl font-display text-[clamp(1.9rem,4vw,3.2rem)] font-light leading-[1.08] text-balance text-eggplant-700">
              The next time you visit,{" "}
              <em className="italic text-eggplant-600">let the hospital wait for you.</em>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-[15px] leading-[1.8] text-eggplant-500">
              Book your visit now — or check yourself in if you&rsquo;re already
              at the clinic. It takes about two minutes.
            </p>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link href="/book" className="btn-primary">
                Book an appointment
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </Link>
              <Link href="/checkin" className="btn-ghost">
                I&rsquo;ve arrived — check me in
              </Link>
              <Link href="/queue" className="link-arrow !justify-center">
                Watch the live board
                <svg className="arrow" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M8 7h9v9" /></svg>
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.2}>
            <div className="mx-auto mt-10 max-w-md">
              <EcgLine color="#614051" height={30} className="opacity-80" />
              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-eggplant-400">
                CareSync Clinic · Al Safa Street · Dubai · UAE
              </p>
            </div>
          </Reveal>
        </div>

        {/* gentle heartbeat divider at the very bottom */}
        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-14 h-px max-w-3xl origin-center bg-gradient-to-r from-transparent via-eggplant-300 to-transparent"
        />
      </div>
    </section>
  );
}
