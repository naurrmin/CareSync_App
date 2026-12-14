import Link from "next/link";
import Logo from "./Logo";
import EcgLine from "./EcgLine";

const NAV = [
  { href: "/login", label: "Sign in or create an account ↗" },
  { href: "/profile", label: "My profile ↗" },
  { href: "/book", label: "Book an appointment ↗" },
  { href: "/checkin", label: "Digital check-in ↗" },
  { href: "/scan", label: "Scan ID & face ↗" },
  { href: "/pharmacy", label: "Pharmacy pickup ↗" },
  { href: "/queue", label: "Live queue board ↗" },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-beige-100 text-eggplant-500">
      {/* warm terracotta glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-72 w-[720px] -translate-x-1/2 rounded-full bg-blush-300/25 blur-[110px]" />

      <div className="relative mx-auto max-w-7xl px-5 pb-10 pt-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1.2fr]">
          {/* Brand */}
          <div>
            <div className="mb-5 flex h-14 items-center">
              <span className="flex items-center rounded-full px-0 py-0">
                <Logo height={42} />
              </span>
            </div>
            <p className="max-w-sm text-[14.5px] leading-relaxed text-eggplant-500">
              Book, check in, get your token — and spend less time waiting.
            </p>
            <div className="mt-6">
              <EcgLine color="#614051" height={26} className="opacity-80" />
            </div>
          </div>

          {/* Explore — function.ai mono underline links */}
          <div>
            <h4 className="mb-4 font-mono text-[10.5px] uppercase tracking-[0.07em] text-eggplant-400">
              Explore
            </h4>
            <ul className="space-y-3">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    className="group inline-flex items-center gap-2 font-mono text-[12.5px] uppercase tracking-[0.07em] text-eggplant-500 transition-colors hover:text-blush-600"
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="mb-4 font-mono text-[10.5px] uppercase tracking-[0.07em] text-eggplant-400">
              Visit us
            </h4>
            <ul className="space-y-3 font-mono text-[12.5px] uppercase tracking-[0.07em] text-eggplant-500">
              <li>CareSync Clinic</li>
              <li>Al Safa Street, Dubai</li>
              <li>800 2273 796</li>
              <li>hello@caresync.health</li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-eggplant-200/70 pt-7 font-mono text-[11px] uppercase tracking-[0.07em] text-eggplant-400 sm:flex-row">
          <p>© 2026 CareSync — Concept webapp for a smarter patient journey</p>
          <p className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-blush-400" />
            Live queue · Dubai, UAE
          </p>
        </div>
      </div>
    </footer>
  );
}
