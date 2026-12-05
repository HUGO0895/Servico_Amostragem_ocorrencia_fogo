import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// em desenvolvimento, /api/* é repassado para o Flask
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:5000" } },
});
