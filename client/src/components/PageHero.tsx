"use client";

import { motion } from "framer-motion";
import EcgLine from "@/components/EcgLine";
import type { ReactNode } from "react";

/** Shared editorial page header — function.ai language */
export default function PageHero({
  eyebrow,
  title,
  accent,
  children,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden px-5 pb-14 pt-32 sm:px-8 lg:pb-16 lg:pt-40">
      <div className="relative mx-auto max-w-7xl">
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="eyebrow"
        >
          {eyebrow}
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 26, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.85, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 max-w-3xl font-display text-[clamp(2.4rem,5vw,4.2rem)] font-light leading-[1.04] text-balance text-eggplant-700"
        >
          {title}{" "}
          {accent && (
            <em className="italic text-eggplant-600">{accent}</em>
          )}
        </motion.h1>
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          {children}
          <div className="mt-10 max-w-xl">
            <EcgLine color="#614051" height={30} />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
