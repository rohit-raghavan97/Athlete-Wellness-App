import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172026",
        muted: "#667085",
        line: "#d9e2e7",
        panel: "#f7faf9",
        brand: "#176b63",
        brandDark: "#0e433e",
        warning: "#b7791f",
        danger: "#b42318",
        success: "#16794f"
      },
      boxShadow: {
        soft: "0 10px 30px rgba(23, 32, 38, 0.08)"
      }
    },
  },
  plugins: [],
};

export default config;
