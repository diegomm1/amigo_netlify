import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { space: "#070B14", cian: "#00F0FF", violeta: "#7B2CBF" },
      fontFamily: { display: ["var(--font-display)", "sans-serif"], sans: ["var(--font-body)", "sans-serif"] }
    }
  },
  plugins: []
};
export default config;
