import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "hsl(var(--bg))",
        surface: "hsl(var(--surface))",
        elevated: "hsl(var(--elevated))",
        line: "hsl(var(--line))",
        fg: "hsl(var(--fg))",
        muted: "hsl(var(--muted))",
        violet: { DEFAULT: "hsl(var(--violet))", soft: "hsl(var(--violet) / 0.07)" },
        cyan: { DEFAULT: "hsl(var(--cyan))", soft: "hsl(var(--cyan) / 0.07)" },
        pink: { DEFAULT: "hsl(var(--pink))" },
        success: "hsl(var(--success))",
        danger: "hsl(var(--danger))",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "Segoe UI", "sans-serif"],
        display: ["Space Grotesk", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 6px 20px -6px hsl(var(--violet) / 0.45)",
        lift: "0 12px 32px -12px rgba(16,16,20,0.18)",
      },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-12px)" } },
      },
      animation: {
        shimmer: "shimmer 1.6s infinite",
        float: "float 8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
