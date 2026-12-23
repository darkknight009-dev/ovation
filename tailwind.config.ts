import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#171717",
          "80": "rgba(23,23,23,0.8)",
          "70": "rgba(23,23,23,0.72)",
          "60": "rgba(23,23,23,0.62)",
          "40": "rgba(23,23,23,0.42)",
          "15": "rgba(23,23,23,0.15)",
          "10": "rgba(23,23,23,0.1)",
          "08": "rgba(23,23,23,0.07)",
        },
        paper: {
          DEFAULT: "#F5F0E8",
          deep: "#EAE3D6",
        },
        signal: {
          DEFAULT: "#E54832",
          deep: "#C23A27",
        },
        // Functional status colours only (accessibility), never decorative.
        ok: "#2F6B4F",
        warn: "#9A6400",
        err: "#B3261E",
      },
      fontFamily: {
        display: ["var(--font-display)", "Space Grotesk", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "Inter", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      letterSpacing: {
        eyebrow: "0.18em",
        tightest: "-0.045em",
      },
      borderRadius: {
        none: "0",
        xs: "2px",
        sm: "4px",
        md: "6px",
      },
      boxShadow: {
        lift: "0 24px 48px -24px rgba(23,23,23,0.35)",
        ticket: "0 2px 0 0 rgba(23,23,23,0.14)",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        "pulse-dot": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
      },
      animation: {
        marquee: "marquee 28s linear infinite",
        "pulse-dot": "pulse-dot 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
