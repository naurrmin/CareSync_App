"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/**
 * function.ai-style preloader — a pure black veil with a thin line
 * loader glyph (outer segmented ring + inner solid ring), then a clean
 * upward reveal. Shows once per session so navigation stays instant.
 */
export default function Preloader() {
  const [show, setShow] = useState(true);

  useEffect(() => {
    if (sessionStorage.getItem("cs-loaded")) {
      setShow(false);
      return;
    }
    const t = setTimeout(() => {
      sessionStorage.setItem("cs-loaded", "1");
      setShow(false);
    }, 1500);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ y: "-100%", opacity: 1 }}
          transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-eggplant-950"
        >
          {/* thin-line loader glyph */}
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden>
            {/* outer segmented ring — rotates */}
            <g className="animate-loader-rotate" style={{ transformOrigin: "32px 32px" }}>
              {Array.from({ length: 12 }).map((_, i) => {
                const a = (i * 30 * Math.PI) / 180;
                const r0 = 27;
                const r1 = 29;
                const w = 3.4;
                // round so server & client render the exact same attributes
                // (Math.sin differs in the last bits between Node and the browser)
                const x1 = (32 + Math.cos(a) * r0).toFixed(2);
                const y1 = (32 + Math.sin(a) * r0).toFixed(2);
                const x2 = (32 + Math.cos(a) * r1).toFixed(2);
                const y2 = (32 + Math.sin(a) * r1).toFixed(2);
                return (
                  <line
                    key={i}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#F2EBE2"
                    strokeWidth={w}
                    strokeLinecap="round"
                    opacity={0.25 + (i / 12) * 0.75}
                  />
                );
              })}
            </g>
            {/* inner solid ring — gentle counter-rotation */}
            <g className="animate-loader-rotate" style={{ transformOrigin: "32px 32px", animationDirection: "reverse", animationDuration: "2.2s" }}>
              <circle cx="32" cy="32" r="18" stroke="#C29CAE" strokeWidth="1.6" />
            </g>
            {/* pulse dot */}
            <circle cx="32" cy="32" r="2.6" fill="#C29CAE" />
          </svg>

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.6 }}
            className="mt-7 font-mono text-[10px] uppercase tracking-[0.3em] text-eggplant-500/80"
          >
            CareSync — care, synchronised
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
