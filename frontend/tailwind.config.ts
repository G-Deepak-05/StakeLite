import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  "#ecfdf5",
          100: "#d1fae5",
          300: "#6ee7b7",
          400: "#34d399",
          500: "#10b981",
          600: "#059669",
          700: "#047857",
        },
        gold: {
          300: "#fcd34d",
          400: "#fbbf24",
          500: "#f59e0b",
          600: "#d97706",
        },
        violet: {
          400: "#a78bfa",
          500: "#8b5cf6",
          600: "#7c3aed",
        },
        surface: {
          950: "#04070f",
          900: "#070b14",
          800: "#0d1425",
          700: "#151e35",
          600: "#1e2a45",
          500: "#263454",
        },
      },
      fontFamily: {
        sans:    ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
      },
      animation: {
        "spin-slow":   "spin 3s linear infinite",
        "bounce-slow": "bounce 2s infinite",
        "fade-in":     "fadeIn 0.25s ease-out",
        "slide-up":    "slideUp 0.35s ease-out",
        "float":       "float 4s ease-in-out infinite",
        "pulse-glow":  "pulseGlow 2.5s ease-in-out infinite",
      },
      keyframes: {
        fadeIn:    { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        slideUp:   { "0%": { opacity: "0", transform: "translateY(12px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        float:     { "0%, 100%": { transform: "translateY(0px)" }, "50%": { transform: "translateY(-10px)" } },
        pulseGlow: { "0%, 100%": { boxShadow: "0 0 20px rgba(16,185,129,0.15)" }, "50%": { boxShadow: "0 0 40px rgba(16,185,129,0.35)" } },
      },
      backgroundImage: {
        "hero-gradient": "radial-gradient(ellipse 90% 55% at 50% -5%, rgba(16,185,129,0.11) 0%, transparent 65%)",
        "card-shine":    "linear-gradient(135deg, rgba(255,255,255,0.03) 0%, transparent 60%)",
      },
    },
  },
  plugins: [],
};

export default config;
