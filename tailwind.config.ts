import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        night: "var(--bg-primary)",
        cream: "#ece6d8",
        soft: "#c0bcb2",
        "phone-red": "#c8321f",
        brass: "#c99a4a",
        dawn: "#f0dfa4",
        "fog-blue": "#9db3c3",
        quiet: "#111214",
        ocean: "#0b4a70",
      },
      fontFamily: {
        serif: ["var(--font-bodoni)", "Georgia", "serif"],
        sans: ["var(--font-hanken)", "system-ui", "sans-serif"],
        hand: ["var(--font-caveat)", "cursive"],
      },
    },
  },
  plugins: [],
};

export default config;
