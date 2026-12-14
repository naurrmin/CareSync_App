"use client";

/**
 * Animated ECG heartbeat line — the brand motif drawn from the CareSync logo.
 * A faint baseline trace + a bright "monitor sweep" that travels across it.
 */
export default function EcgLine({
  color = "#614051",
  height = 40,
  className = "",
}: {
  color?: string;
  height?: number;
  className?: string;
}) {
  // One beat: flat · p-wave · flat · q · R spike · S dip · recover · t-wave · flat  (returns to baseline)
  const beat =
    "l12 0 l3 -3 l3 3 l6 0 l2 5 l4 -22 l4 26 l3 -9 l4 -6 l5 6 l14 0 ";
  const d = `M0 30 ${beat.repeat(11)}`;
  const gid = `ecg-${color.replace(/[^a-z0-9]/gi, "")}`;

  return (
    <svg
      viewBox="0 0 660 60"
      preserveAspectRatio="none"
      height={height}
      className={`w-full ${className}`}
      aria-hidden
    >
      <defs>
        <linearGradient id={gid} x1="0" x2="1">
          <stop offset="0" stopColor={color} stopOpacity="0" />
          <stop offset="0.1" stopColor={color} stopOpacity="1" />
          <stop offset="0.9" stopColor={color} stopOpacity="1" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* faint full trace */}
      <path d={d} fill="none" stroke={color} strokeWidth="1.6" opacity="0.32" strokeLinejoin="round" strokeLinecap="round" />

      {/* bright sweeping segment */}
      <path
        d={d}
        fill="none"
        stroke={`url(#${gid})`}
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
        pathLength={1}
        style={{
          strokeDasharray: "0.30 0.70",
          animation: "ecg-sweep 3.4s linear infinite",
        }}
      />

      <style>{`
        @keyframes ecg-sweep {
          0%   { stroke-dashoffset: 1; }
          100% { stroke-dashoffset: -1; }
        }
      `}</style>
    </svg>
  );
}
