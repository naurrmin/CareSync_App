"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Logo from "./Logo";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/book", label: "Book" },
  { href: "/checkin", label: "Check-in" },
  { href: "/scan", label: "Scan ID" },
  { href: "/pharmacy", label: "Pharmacy" },
  { href: "/queue", label: "Live Queue" },
];

type NavUser = { name: string; email: string };

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<NavUser | null>(null);
  const pathname = usePathname();

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.user) {
          setUser({ name: data.user.name, email: data.user.email });
          return;
        }
      }
    } catch {
      /* offline */
    }
    setUser(null);
  }, []);

  useEffect(() => {
    refreshUser();
    const onAuth = () => refreshUser();
    window.addEventListener("caresync:auth", onAuth);
    return () => window.removeEventListener("caresync:auth", onAuth);
  }, [refreshUser, pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled
          ? "border-b border-eggplant-200/70 bg-beige-100/90 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        {/* Logo — cream plate (its natural brand home), generous clearance, nothing overlaps it */}
        <Link href="/" aria-label="CareSync home" className="relative z-[60] shrink-0">
          <span className="flex items-center rounded-full bg-transparent px-1 py-1">
            <Logo height={scrolled ? 42 : 50} />
          </span>
        </Link>

        {/* Desktop links — function.ai mono language */}
        <nav className="hidden items-center gap-5 xl:gap-7 lg:flex">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`group relative font-mono text-[11.5px] uppercase tracking-[0.07em] transition-colors duration-300 ${
                  active ? "text-eggplant-700" : "text-eggplant-500 hover:text-eggplant-700"
                }`}
              >
                {l.label}
                <span
                  className={`absolute -bottom-1.5 left-0 h-px w-full origin-left bg-eggplant-600 transition-transform duration-300 ${
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {/* account — auth-aware */}
          {user ? (
            <Link
              href="/profile"
              aria-label="Open my profile"
              className="group hidden items-center gap-2.5 rounded-full border border-eggplant-200/70 bg-white/70 py-1.5 pl-1.5 pr-4 backdrop-blur transition-all duration-300 hover:border-eggplant-300 hover:shadow-card sm:inline-flex"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-eggplant-600 font-mono text-[10px] font-semibold text-beige-50">
                {user.name
                  .split(" ")
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join("")
                  .toUpperCase()}
              </span>
              <span className="max-w-[120px] truncate font-mono text-[11px] uppercase tracking-[0.07em] text-eggplant-600 group-hover:text-eggplant-700">
                {user.name.split(" ")[0]}
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="btn-ghost hidden !px-5 !py-2.5 text-[11px] sm:inline-flex"
            >
              Sign in
            </Link>
          )}

          <span className="hidden sm:inline-flex">
            <Link
              href="/book"
              className="btn-primary !px-6 !py-2.5 text-[12px]"
            >
              Book now
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </span>

          {/* Mobile toggle */}
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={open}
            className="relative z-[60] flex h-11 w-11 items-center justify-center rounded-full border border-eggplant-300/70 bg-beige-100/80 backdrop-blur lg:hidden"
          >
            <span className="relative block h-[14px] w-[18px]">
              <span className={`absolute left-0 top-0 h-[2px] w-full bg-eggplant-700 transition-all duration-300 ${open ? "top-[6px] rotate-45" : ""}`} />
              <span className={`absolute left-0 top-[6px] h-[2px] w-full bg-eggplant-700 transition-all duration-300 ${open ? "opacity-0" : ""}`} />
              <span className={`absolute left-0 top-[12px] h-[2px] w-full bg-eggplant-700 transition-all duration-300 ${open ? "top-[6px] -rotate-45" : ""}`} />
            </span>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={() => setOpen(false)}
              className="fixed inset-x-0 bottom-0 top-[76px] z-40 bg-eggplant-950/45 backdrop-blur-sm lg:hidden"
            />
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-50 overflow-hidden border-b border-eggplant-200/70 bg-beige-50 border-b border-eggplant-200/70 lg:hidden"
            >
              <div className="space-y-1 px-6 pb-8 pt-4">
                {LINKS.map((l, i) => (
                  <motion.div
                    key={l.href}
                    initial={{ x: -18, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.05 * i, duration: 0.3 }}
                  >
                    <Link
                      href={l.href}
                      className={`block border-b border-eggplant-200/70 py-3.5 font-mono text-[13px] uppercase tracking-[0.07em] ${
                        pathname === l.href
                          ? "text-eggplant-700"
                          : "text-eggplant-600 hover:text-eggplant-700"
                      }`}
                    >
                      {l.label}
                    </Link>
                  </motion.div>
                ))}
                <Link href="/book" className="btn-primary mt-2 w-full">
                  Book an appointment
                </Link>
                {user ? (
                  <Link
                    href="/profile"
                    className="btn-ghost mt-3 w-full"
                    onClick={() => setOpen(false)}
                  >
                    My profile
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="btn-ghost mt-3 w-full"
                    onClick={() => setOpen(false)}
                  >
                    Sign in / Create account
                  </Link>
                )}
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
