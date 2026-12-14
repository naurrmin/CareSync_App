import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        /* ---------------------------------------------------------------
         * CareSync × function.ai design language — LIGHT EDITION
         * Palette from the user's colour board:
         *   eggplant  #614051  (97, 64, 81)   — ink, accents, dark bands
         *   beige     #F2EBE2  (242, 235, 226) — page ground, light text
         * blush = rose-tinted plum family (tints of eggplant toward rose)
         * for accents on dark bands and functional error tones.
         * ------------------------------------------------------------- */
        eggplant: {
          950: "#2A1D25", // deepest section ground
          900: "#352631", // dark band ground
          850: "#3D2C39",
          800: "#463341", // panels on dark bands
          700: "#513B48", // strong headings on light
          600: "#614051", // THE eggplant — core ink & accent
          500: "#7A5F6F", // body text on light
          400: "#947C8B", // muted labels
          300: "#AE9AA8", // faint numerals, placeholders
          200: "#C9BAC5", // hairlines on light
          100: "#E4DAE1", // chips / hover tints
          50: "#F2EDEF", // near-white plum wash
        },
        beige: {
          25: "#FBF9F5",
          50: "#F7F3EC",
          100: "#F2EBE2", // THE white beige — page ground
          200: "#E9E2D3",
          300: "#DDD4C0",
          400: "#C9BCA4",
          500: "#AE9F82",
        },
        blush: {
          600: "#8A3E55", // wine-plum — errors & strong accents
          500: "#95566F",
          400: "#A97791",
          300: "#C29CAE", // rose-plum — accents on dark bands
          200: "#DCC6D4",
          100: "#EFDFE8",
        },
      },
      fontFamily: {
        display: ["var(--font-playfair)", "Georgia", "serif"],
        sans: ["var(--font-manrope)", "system-ui", "sans-serif"],
        mono: ["var(--font-martian)", "Martian Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        arch: "9999px 9999px 24px 24px",
        "4xl": "2rem",
      },
      boxShadow: {
        soft: "0 24px 60px -30px rgba(42,29,37,0.35)",
        card: "0 14px 34px -18px rgba(42,29,37,0.22)",
        "card-hover": "0 26px 60px -22px rgba(42,29,37,0.30)",
        glow: "0 0 44px rgba(97,64,81,0.30)",
        inset: "inset 0 1px 0 rgba(255,255,255,0.60)",
      },
      backgroundImage: {
        // dark eggplant band gradient (function.ai dark-section language)
        "plum-grad": "linear-gradient(135deg, #2A1D25 0%, #3D2C39 52%, #614051 100%)",
        // light rose wash tile
        "blush-grad": "linear-gradient(160deg, #F2EDEF 0%, #E4DAE1 55%, #DCC6D4 100%)",
        grain: "url(/images/noise.svg)",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        "float-y": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-14px)" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.9)", opacity: "0.7" },
          "70%": { transform: "scale(1.6)", opacity: "0" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "scan-line": {
          "0%, 100%": { top: "8%" },
          "50%": { top: "88%" },
        },
        "spin-slow": {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
        "dash-draw": {
          to: { strokeDashoffset: "0" },
        },
        "loader-rotate": {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        marquee: "marquee 38s linear infinite",
        "marquee-slow": "marquee 60s linear infinite",
        "marquee-fast": "marquee 26s linear infinite",
        "float-y": "float-y 7s ease-in-out infinite",
        "float-y-slow": "float-y 10s ease-in-out infinite",
        "pulse-ring": "pulse-ring 2.4s cubic-bezier(0.4,0,0.6,1) infinite",
        shimmer: "shimmer 2.6s linear infinite",
        "scan-line": "scan-line 3.2s ease-in-out infinite",
        "spin-slow": "spin-slow 18s linear infinite",
        "loader-rotate": "loader-rotate 1.1s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
