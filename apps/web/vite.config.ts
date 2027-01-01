import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  root: import.meta.dirname,
  base: "/",
  build: { sourcemap: false, minify: true },
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      events: path.resolve(import.meta.dirname, "../../node_modules/events/events.js"),
    },
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom/client",
      "livekit-client",
      "@cornerstonejs/core",
      "@cornerstonejs/tools",
      "@cornerstonejs/metadata",
      "events",
      "nifti-reader-js",
    ],
  },
  server: {
    fs: { allow: [path.resolve(import.meta.dirname, "../..")] },
    host: "0.0.0.0",
    port: parseInt(process.env.PORT || "8443"),
    strictPort: true,
    allowedHosts: true,
    watch: { awaitWriteFinish: { stabilityThreshold: 250, pollInterval: 100 } },
    proxy: {
      "/api": {
        target: process.env.UDA_API_PROXY || "http://127.0.0.1:8000",
        changeOrigin: true,
        ws: true,
      },
      "/static": {
        target: process.env.UDA_API_PROXY || "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: "0.0.0.0",
    port: parseInt(process.env.PORT || "8443"),
    proxy: {
      "/api": {
        target: process.env.UDA_API_PROXY || "http://127.0.0.1:8000",
        changeOrigin: true,
        ws: true,
      },
      "/static": {
        target: process.env.UDA_API_PROXY || "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
});
