import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#EEF2FF",
          100: "#E0E7FF",
          500: "#6366F1",
          600: "#4F46E5",
          700: "#4338CA"
        }
      },
      fontFamily: {
        serif: ["ui-serif", "Georgia", "Cambria", "serif"]
      },
      boxShadow: {
        card: "0 4px 14px rgba(0,0,0,0.06)"
      },
      borderRadius: {
        card: "16px"
      }
    }
  },
  plugins: []
};
export default config;
