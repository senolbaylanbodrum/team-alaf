import type { Config } from "tailwindcss";

// Renkler CSS değişkenlerinden gelir (koyu = varsayılan, açık tema = isteğe bağlı).
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', "Inter", "-apple-system", "BlinkMacSystemFont", '"SF Pro Display"', '"Segoe UI"', "Roboto", "sans-serif"],
      },
      colors: {
        base: v("base"),
        panel: v("panel"),
        surface: v("surface"),
        line: v("line"),
        ink: v("ink"),
        mute: v("mute"),
        dim: v("dim"),
        gold: { 300: v("gold-300"), 400: v("gold-400"), 500: v("gold-500"), 600: v("gold-600") },
      },
    },
  },
  plugins: [],
};
export default config;
