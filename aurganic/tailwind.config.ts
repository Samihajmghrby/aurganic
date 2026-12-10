import type { Config } from "tailwindcss";

export default {
  content: ["./src/components/**/*.{ts,tsx}", "./src/app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        line: "var(--line)",
        accent: "var(--accent)",
        "accent-ink": "var(--accent-ink)",
        tint: "var(--tint)",
        warm: "var(--warm)",
        "warm-ink": "var(--warm-ink)",
        "u-s": "var(--u-s)",
        "u-p": "var(--u-p)",
        "u-f": "var(--u-f)",
        "u-fr": "var(--u-fr)",
        "u-d": "var(--u-d)",
        danger: "var(--danger)",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
      },
    },
  },
  plugins: [],
} satisfies Config;
