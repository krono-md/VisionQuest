import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    // Expose on the LAN so the app can be tested from a real phone.
    // Bind IPv4 explicitly — some phones/routers don't handle the
    // default IPv6 (::) listener well.
    host: "0.0.0.0",
    strictPort: true,
    // Allow the temporary Cloudflare quick-tunnel domain used for
    // testing the app on a phone when LAN access is blocked.
    allowedHosts: [".trycloudflare.com"],
  },
});
