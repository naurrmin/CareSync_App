/* Concept ticker — the patient's path through the app, in one line.
   (No company names: CareShield is our own dummy insurance app.) */
const STEPS = [
  "Book a doctor",
  "Scan your Emirates ID",
  "Get your token",
  "Check in at the door",
  "Watch the live queue",
  "Pharmacy meds ready",
  "Insurance pre-approved",
];

export default function Marquee() {
  const items = [...STEPS, ...STEPS];
  return (
    <section aria-label="How the app flows" className="border-y border-eggplant-900 bg-eggplant-950 py-5">
      <div className="marquee-mask overflow-hidden">
        <div className="flex w-max animate-marquee items-center gap-10 whitespace-nowrap">
          {items.map((p, i) => (
            <span key={i} className="flex items-center gap-10">
              <span className="font-mono text-[11.5px] uppercase tracking-[0.07em] text-beige-200/75">
                {p}
              </span>
              <span aria-hidden className="font-mono text-blush-300">↗</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
