"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

const dirMap = {
  up: { y: 42, x: 0 },
  down: { y: -42, x: 0 },
  left: { x: 56, y: 0 },
  right: { x: -56, y: 0 },
  none: { x: 0, y: 0 },
};

type Dir = keyof typeof dirMap;

export default function Reveal({
  children,
  delay = 0,
  duration = 0.85,
  direction = "up",
  distance,
  once = true,
  className = "",
  blur = true,
}: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  direction?: Dir;
  distance?: number;
  once?: boolean;
  className?: string;
  blur?: boolean;
}) {
  const d = dirMap[direction];
  const off = {
    x: distance ? (direction === "left" || direction === "right" ? (direction === "left" ? distance : -distance) : 0) : d.x,
    y: distance ? (direction === "up" || direction === "down" ? (direction === "up" ? distance : -distance) : 0) : d.y,
  };

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, ...off, filter: blur ? "blur(6px)" : "none" }}
      whileInView={{ opacity: 1, x: 0, y: 0, filter: "blur(0px)" }}
      viewport={{ once, margin: "-80px" }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export const staggerParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

export const staggerChild: Variants = {
  hidden: { opacity: 0, y: 36, filter: "blur(5px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
};
