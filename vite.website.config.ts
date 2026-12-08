import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  root: path.resolve(__dirname, "website"),
  plugins: [react(), tailwindcss()],
  publicDir: path.resolve(__dirname, "website/public"),
  server: {
    port: 4173,
    strictPort: false,
  },
  build: {
    outDir: path.resolve(__dirname, "dist-site"),
    emptyOutDir: true,
    sourcemap: false,
  },
});
