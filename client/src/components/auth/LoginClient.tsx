"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import PageHero from "@/components/PageHero";
import Footer from "@/components/Footer";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:\+971|0)?5\d{8}$/;

function fmtPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 10);
  if (d.startsWith("05")) {
    return d.length > 3 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`.trim() : d;
  }
  return d;
}

function pwProblem(pw: string): string | null {
  if (!pw) return "Please choose a password.";
  if (pw.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(pw)) return "Include at least one letter.";
  if (!/\d/.test(pw)) return "Include at least one number.";
  return null;
}

type PublicUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

function Eye({ on }: { on: boolean }) {
  return on ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* field                                                               */
/* ------------------------------------------------------------------ */

function Field({
  id,
  label,
  error,
  children,
  hint,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children}
      <AnimatePresence initial={false}>
        {(error || hint) && (
          <motion.p
            key={error ? `e-${error}` : `h-${hint}`}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className={`mt-2 text-[12px] leading-snug ${
              error ? "font-semibold text-blush-600" : "text-eggplant-400"
            }`}
          >
            {error || hint}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* page                                                                */
/* ------------------------------------------------------------------ */

type Mode = "signin" | "signup";

type InitialUser = PublicUser | null;

export default function LoginClient({ initialUser }: { initialUser: InitialUser }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [next, setNext] = useState("/profile");
  const [signedIn, setSignedIn] = useState<PublicUser | null>(initialUser);
  const [booting, setBooting] = useState(false);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");

  const [showPw, setShowPw] = useState(false);
  const [showPw2, setShowPw2] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [topError, setTopError] = useState<string | null>(null);
  const [retryAfter, setRetryAfter] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [okNote, setOkNote] = useState<string | null>(null);

  const firstField = useRef<HTMLInputElement | null>(null);

  /* ---- boot: read ?mode / ?next from the url; sync with auth events ---- */
  const boot = useCallback(async () => {
    try {
      const params = new URLSearchParams(window.location.search);
      const m = params.get("mode");
      const n = params.get("next");
      if (m === "signup" || m === "signin") setMode(m);
      if (n && n.startsWith("/") && !n.startsWith("//")) setNext(n);
    } catch {
      /* ignore */
    }
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.user) {
          setSignedIn(data.user as PublicUser);
          return;
        }
      } else if (res.status === 401) {
        setSignedIn(null);
      }
    } catch {
      /* offline — keep whatever the server rendered */
    }
  }, []);

  useEffect(() => {
    boot();
    const onAuth = () => boot();
    window.addEventListener("caresync:auth", onAuth);
    return () => window.removeEventListener("caresync:auth", onAuth);
  }, [boot]);

  /* ---- countdown for rate-limit lockouts ---- */
  useEffect(() => {
    if (retryAfter <= 0) return;
    const t = setInterval(() => setRetryAfter((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [retryAfter]);

  /* ---- validation ---- */
  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (mode === "signup") {
      if (name.trim().length < 3) errs.name = "Please enter your full name.";
      if (!EMAIL_RE.test(email.trim())) errs.email = "Enter a valid email address.";
      if (!PHONE_RE.test(phone.replace(/\D/g, "")))
        errs.phone = "Enter a valid UAE mobile (05x xxx xxxx).";
      const p = pwProblem(password);
      if (p) errs.password = p;
      if (password !== password2) errs.password2 = "Passwords don't match.";
    } else {
      if (!identifier.trim()) errs.identifier = "Enter your email or mobile number.";
      if (!password) errs.password = "Enter your password.";
    }
    setFieldErrs(errs);
    return Object.keys(errs).length === 0;
  }

  function blurField(f: string) {
    setTouched((t) => ({ ...t, [f]: true }));
    // live-validate just the field that was touched
    setFieldErrs((prev) => {
      const errs = { ...prev };
      let e: string | undefined;
      if (mode === "signup") {
        if (f === "name" && name.trim().length < 3) e = "Please enter your full name.";
        if (f === "email" && !EMAIL_RE.test(email.trim())) e = "Enter a valid email address.";
        if (f === "phone" && !PHONE_RE.test(phone.replace(/\D/g, "")))
          e = "Enter a valid UAE mobile (05x xxx xxxx).";
        if (f === "password") e = pwProblem(password) ?? undefined;
        if (f === "password2" && password !== password2) e = "Passwords don't match.";
      } else {
        if (f === "identifier" && !identifier.trim()) e = "Enter your email or mobile number.";
        if (f === "password" && !password) e = "Enter your password.";
      }
      if (e) errs[f] = e;
      else delete errs[f];
      return errs;
    });
  }

  /* ---- submit ---- */
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTopError(null);
    setOkNote(null);
    if (retryAfter > 0) return;
    if (!validate()) return;
    setSubmitting(true);

    try {
      const url = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        mode === "signup"
          ? {
              name: name.trim(),
              email: email.trim(),
              phone: phone.replace(/\D/g, ""),
              dob,
              gender,
              password,
            }
          : { identifier: identifier.trim(), password };

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({ ok: false, error: "Something went wrong." }));

      if (res.ok && data.ok) {
        setSignedIn(data.user as PublicUser);
        window.dispatchEvent(new Event("caresync:auth"));
        setOkNote(
          mode === "signup"
            ? "Account created — welcome to CareSync."
            : `Welcome back, ${String(data.user?.name ?? "").split(" ")[0]}.`
        );
        // let the navbar catch up, then go
        setTimeout(() => router.push(next), 550);
        return;
      }

      if (res.status === 429 && typeof data.retryAfter === "number") {
        setRetryAfter(Math.min(90, Math.max(1, data.retryAfter)));
        setTopError(data.error ?? "Too many attempts — please wait a moment.");
      } else if (data.fields) {
        setFieldErrs(data.fields);
        setTopError(data.error ?? "Please fix the highlighted fields.");
      } else {
        setTopError(data.error ?? "Something went wrong — please try again.");
      }
    } catch {
      setTopError("We couldn't reach the clinic server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  /* ---- switch mode resets errors, keeps useful fields ---- */
  function switchMode(m: Mode) {
    setMode(m);
    setFieldErrs({});
    setTouched({});
    setTopError(null);
    setRetryAfter(0);
    setOkNote(null);
    requestAnimationFrame(() => firstField.current?.focus());
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setSignedIn(null);
    setIdentifier("");
    setPassword("");
    window.dispatchEvent(new Event("caresync:auth"));
  }

  const err = (f: string) => (touched[f] || fieldErrs[f] ? fieldErrs[f] : undefined);

  /* ------------------------------------------------------------------ */
  /* render                                                              */
  /* ------------------------------------------------------------------ */

  return (
    <>
      <PageHero
        eyebrow="Your account"
        title="One sign-in for"
        accent="the whole clinic."
      >
        <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-eggplant-500">
          Your visits, tokens and details — kept in one place. Create a free
          account in under a minute, or sign back in to pick up where you left off.
        </p>
      </PageHero>

      <section className="relative px-5 pb-24 sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_460px] lg:gap-16">
          {/* ---------- left: what an account unlocks ---------- */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="order-2 lg:order-1"
          >
            <p className="eyebrow">What your account unlocks</p>
            <ul className="mt-8 space-y-7">
              {[
                {
                  t: "Your patient profile",
                  d: "Name, mobile and date of birth — filled in once, then reused by every booking form.",
                  icon: (
                    <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>
                  ),
                },
                {
                  t: "Your visit history",
                  d: "Every appointment, its reference, doctor and live status — on one page, always up to date.",
                  icon: (
                    <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>
                  ),
                },
                {
                  t: "Faster check-in",
                  d: "Your mobile number links you to the live queue instantly — no re-typing at the door.",
                  icon: (
                    <><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" /><path d="M7 12h10" /></>
                  ),
                },
                {
                  t: "Password-protected",
                  d: "Passwords are salted and hashed, sign-ins are rate-limited, and sessions stay on your device only.",
                  icon: (
                    <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>
                  ),
                },
              ].map((row) => (
                <li key={row.t} className="flex items-start gap-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-eggplant-200/80 bg-white/70 text-eggplant-600">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      {row.icon}
                    </svg>
                  </span>
                  <div>
                    <h3 className="font-display text-[1.15rem] font-semibold text-eggplant-700">{row.t}</h3>
                    <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-eggplant-500">{row.d}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-10 border-l-2 border-eggplant-300/60 pl-5">
              <p className="text-[14px] italic leading-relaxed text-eggplant-500">
                &ldquo;Book, check in and collect — without repeating yourself at
                every desk.&rdquo;
              </p>
            </div>
          </motion.div>

          {/* ---------- right: the auth card ---------- */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.18 }}
            className="order-1 lg:order-2"
          >
            <div className="card-plum p-7 sm:p-9">
              {booting ? (
                <div className="flex h-[420px] items-center justify-center">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-eggplant-400">
                    Checking your session…
                  </p>
                </div>
              ) : signedIn ? (
                /* -------- already signed in -------- */
                <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-arch border border-eggplant-200 bg-eggplant-100 font-display text-[1.6rem] font-semibold text-eggplant-700">
                    {signedIn.name
                      .split(" ")
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")
                      .toUpperCase()}
                  </span>
                  <h2 className="mt-5 font-display text-[1.6rem] font-semibold text-eggplant-700">
                    You&rsquo;re signed in
                  </h2>
                  <p className="mt-2 text-[14px] text-eggplant-500">
                    {signedIn.name} · {signedIn.email}
                  </p>
                  {okNote && (
                    <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.1em] text-eggplant-600">
                      {okNote}
                    </p>
                  )}
                  <div className="mt-8 flex w-full flex-col gap-3">
                    <Link href="/profile" className="btn-primary w-full">
                      Go to your profile
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                    </Link>
                    <button onClick={signOut} className="btn-ghost w-full" type="button">
                      Sign out
                    </button>
                  </div>
                </div>
              ) : (
                /* -------- the form -------- */
                <>
                  {/* tabs */}
                  <div className="mb-8 grid grid-cols-2 gap-1 border-b border-eggplant-200/70">
                    {(["signin", "signup"] as Mode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => switchMode(m)}
                        className={`relative pb-3.5 pt-1 font-mono text-[11.5px] uppercase tracking-[0.12em] transition-colors duration-300 ${
                          mode === m ? "text-eggplant-700" : "text-eggplant-400 hover:text-eggplant-600"
                        }`}
                      >
                        {m === "signin" ? "Sign in" : "Create account"}
                        <span
                          className={`absolute bottom-0 left-0 h-[2px] w-full bg-eggplant-600 transition-transform duration-300 ${
                            mode === m ? "scale-x-100" : "scale-x-0"
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  <h2 className="font-display text-[1.55rem] font-semibold leading-tight text-eggplant-700">
                    {mode === "signin" ? "Welcome back." : "Join CareSync — it's free."}
                  </h2>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-eggplant-500">
                    {mode === "signin"
                      ? "Sign in with the email or mobile number you registered."
                      : "One minute now saves you the front-desk forms later."}
                  </p>

                  {/* top error */}
                  <AnimatePresence>
                    {topError && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="mt-5 flex items-start gap-3 rounded-sm border border-blush-600/30 bg-blush-100/70 px-4 py-3"
                        role="alert"
                      >
                        <svg className="mt-0.5 shrink-0 text-blush-600" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" />
                        </svg>
                        <p className="text-[13px] font-semibold leading-snug text-blush-600">{topError}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <form onSubmit={onSubmit} noValidate className="mt-7 space-y-6">
                    {mode === "signup" ? (
                      <motion.div
                        key="signup-fields"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-6"
                      >
                        <Field id="f-name" label="Full name" error={err("name")}>
                          <input
                            ref={firstField}
                            id="f-name"
                            type="text"
                            autoComplete="name"
                            className={`field-input ${err("name") ? "field-input-error" : ""}`}
                            placeholder="e.g. Sara Al Marzooqi"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            onBlur={() => blurField("name")}
                          />
                        </Field>

                        <Field id="f-email" label="Email" error={err("email")}>
                          <input
                            id="f-email"
                            type="email"
                            autoComplete="email"
                            className={`field-input ${err("email") ? "field-input-error" : ""}`}
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            onBlur={() => blurField("email")}
                          />
                        </Field>

                        <Field
                          id="f-phone"
                          label="UAE mobile"
                          error={err("phone")}
                          hint="Used to link your bookings and queue tokens"
                        >
                          <input
                            id="f-phone"
                            type="tel"
                            inputMode="numeric"
                            autoComplete="tel"
                            className={`field-input ${err("phone") ? "field-input-error" : ""}`}
                            placeholder="050 123 4567"
                            value={phone}
                            onChange={(e) => setPhone(fmtPhone(e.target.value))}
                            onBlur={() => blurField("phone")}
                          />
                        </Field>

                        <div className="grid grid-cols-2 gap-5">
                          <Field id="f-dob" label="Date of birth (optional)">
                            <input
                              id="f-dob"
                              type="date"
                              className="field-input"
                              value={dob}
                              onChange={(e) => setDob(e.target.value)}
                            />
                          </Field>
                          <Field id="f-gender" label="Gender (optional)">
                            <select
                              id="f-gender"
                              className="field-input cursor-pointer"
                              value={gender}
                              onChange={(e) => setGender(e.target.value)}
                            >
                              <option value="">Select…</option>
                              <option value="Female">Female</option>
                              <option value="Male">Male</option>
                            </select>
                          </Field>
                        </div>

                        <Field id="f-pw" label="Password" error={err("password")}>
                          <div className="relative">
                            <input
                              id="f-pw"
                              type={showPw ? "text" : "password"}
                              autoComplete="new-password"
                              className={`field-input pr-10 ${err("password") ? "field-input-error" : ""}`}
                              placeholder="At least 8 characters, with a number"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              onBlur={() => blurField("password")}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPw((v) => !v)}
                              aria-label={showPw ? "Hide password" : "Show password"}
                              className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-2 text-eggplant-400 transition-colors hover:text-eggplant-700"
                            >
                              <Eye on={showPw} />
                            </button>
                          </div>
                        </Field>

                        <Field id="f-pw2" label="Confirm password" error={err("password2")}>
                          <div className="relative">
                            <input
                              id="f-pw2"
                              type={showPw2 ? "text" : "password"}
                              autoComplete="new-password"
                              className={`field-input pr-10 ${err("password2") ? "field-input-error" : ""}`}
                              placeholder="Type it once more"
                              value={password2}
                              onChange={(e) => setPassword2(e.target.value)}
                              onBlur={() => blurField("password2")}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPw2((v) => !v)}
                              aria-label={showPw2 ? "Hide password" : "Show password"}
                              className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-2 text-eggplant-400 transition-colors hover:text-eggplant-700"
                            >
                              <Eye on={showPw2} />
                            </button>
                          </div>
                        </Field>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="signin-fields"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-6"
                      >
                        <Field id="f-id" label="Email or mobile" error={err("identifier")}>
                          <input
                            ref={firstField}
                            id="f-id"
                            type="text"
                            autoComplete="username"
                            className={`field-input ${err("identifier") ? "field-input-error" : ""}`}
                            placeholder="you@example.com or 050 123 4567"
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            onBlur={() => blurField("identifier")}
                          />
                        </Field>

                        <Field id="f-pw-in" label="Password" error={err("password")}>
                          <div className="relative">
                            <input
                              id="f-pw-in"
                              type={showPw ? "text" : "password"}
                              autoComplete="current-password"
                              className={`field-input pr-10 ${err("password") ? "field-input-error" : ""}`}
                              placeholder="Your password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              onBlur={() => blurField("password")}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPw((v) => !v)}
                              aria-label={showPw ? "Hide password" : "Show password"}
                              className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-2 text-eggplant-400 transition-colors hover:text-eggplant-700"
                            >
                              <Eye on={showPw} />
                            </button>
                          </div>
                        </Field>
                      </motion.div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting || retryAfter > 0}
                      className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-beige-50/40 border-t-beige-50" />
                          {mode === "signin" ? "Signing you in…" : "Creating your account…"}
                        </>
                      ) : retryAfter > 0 ? (
                        `Too many attempts — wait ${retryAfter}s`
                      ) : mode === "signin" ? (
                        "Sign in"
                      ) : (
                        "Create my account"
                      )}
                    </button>
                  </form>

                  <p className="mt-6 text-center text-[13px] text-eggplant-500">
                    {mode === "signin" ? (
                      <>
                        New to CareSync?{" "}
                        <button
                          type="button"
                          onClick={() => switchMode("signup")}
                          className="font-semibold text-eggplant-700 underline decoration-eggplant-300 underline-offset-4 transition-colors hover:text-blush-600"
                        >
                          Create a free account
                        </button>
                      </>
                    ) : (
                      <>
                        Already registered?{" "}
                        <button
                          type="button"
                          onClick={() => switchMode("signin")}
                          className="font-semibold text-eggplant-700 underline decoration-eggplant-300 underline-offset-4 transition-colors hover:text-blush-600"
                        >
                          Sign in instead
                        </button>
                      </>
                    )}
                  </p>

                  <p className="mt-5 border-t border-eggplant-200/60 pt-5 text-center font-mono text-[10px] uppercase leading-relaxed tracking-[0.1em] text-eggplant-400">
                    Demo clinic · passwords are hashed ·
                    <br />
                    sign-ins limited per device
                  </p>
                </>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </>
  );
}
