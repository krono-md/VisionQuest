import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const apiProxy = {
  "/api": {
    target: process.env.VQ_API_URL ?? "http://127.0.0.1:4000",
    changeOrigin: true,
  },
  "/uploads": {
    target: process.env.VQ_API_URL ?? "http://127.0.0.1:4000",
    changeOrigin: true,
  },
};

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
    proxy: apiProxy,
    watch: {
      ignored: ["**/.*.tmpdir", "**/.*.tmpdir/**"],
    },
  },
  preview: {
    proxy: apiProxy,
  },
});
