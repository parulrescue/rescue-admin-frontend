/**
 * Design tokens — shared by rescue-frontend and rescue-admin-frontend (keep both files identical).
 *
 * brand   → primary actions, navigation, focus rings, links. Change the palette below to rebrand.
 * Status colours are deliberately NOT the brand colour so they always mean the same thing:
 *   amber = pending/warning · violet = in progress/info · emerald = completed/active/credit
 *   slate = cancelled/inactive/neutral · rose = destructive/debit/error
 *
 * NOTE: no imports here on purpose ("tailwindcss/colors" fails to resolve when the config is
 * loaded as native ESM, which silently drops every brand-* class in the dev server).
 */
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
          800: "#1e40af",
          900: "#1e3a8a",
          950: "#172554",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.05)",
        pop: "0 10px 38px -10px rgb(15 23 42 / 0.25), 0 10px 20px -15px rgb(15 23 42 / 0.2)",
      },
      keyframes: {
        "pop-in": {
          from: { opacity: "0", transform: "translateY(-4px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in-left": { from: { transform: "translateX(-100%)" }, to: { transform: "translateX(0)" } },
      },
      animation: {
        "pop-in": "pop-in 140ms ease-out",
        "fade-in": "fade-in 150ms ease-out",
        "slide-up": "slide-up 200ms ease-out",
        "slide-in-left": "slide-in-left 220ms ease-out",
      },
    },
  },
  plugins: [],
};
