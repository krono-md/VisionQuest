import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    host: "0.0.0.0",
    strictPort: true,
    allowedHosts: [".trycloudflare.com"],
    watch: {
      // Ignore atomic-save scratch dirs (e.g. ".<file>.tmpdir") so the watcher
      // never tries to lock a temp file that is deleted moments later.
      ignored: ["**/.*.tmpdir", "**/.*.tmpdir/**"],
    },
  },
});
