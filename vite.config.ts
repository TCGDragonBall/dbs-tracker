import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { "@": path.resolve(__dirname, ".") } },
    server: { hmr: process.env.DISABLE_HMR !== "true" },
    build: {
      cssMinify: "lightningcss",
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("/src/data/")) {
              if (id.includes("fusion_world") || id.includes("st01") || id.includes("st02") || id.includes("fb11") || id.includes("fb12") || id.includes("fs13") || id.includes("fs14") || id.includes("fw_promos_extra") || id.includes("fw_energy_markers_extra") || id.includes("fw_events_extra") || id.includes("fw_collectibles_extra")) return "data-fusion";
              if (id.includes("promos")) return "data-promos";
              if (id.includes("expansions") || id.includes("starters") || id.includes("experts")) return "data-expansions";
              const m = id.match(/\/bt(\d+)\.ts$/);
              if (m) {
                const n = Number(m[1]);
                if (n <= 8) return "data-masters-1";
                if (n <= 16) return "data-masters-2";
                if (n <= 24) return "data-masters-3";
                return "data-masters-4";
              }
              return "data-extras";
            }
            if (id.includes("node_modules/firebase") || id.includes("node_modules/@firebase")) return "vendor-firebase";
            if (id.includes("node_modules/exceljs") || id.includes("node_modules/file-saver")) return "vendor-excel";
            if (id.includes("node_modules/recharts") || id.includes("node_modules/d3")) return "vendor-charts";
            if (id.includes("node_modules/motion")) return "vendor-motion";
            if (id.includes("node_modules/lucide-react")) return "vendor-icons";
            if (id.includes("node_modules/react") || id.includes("node_modules/scheduler")) return "vendor-react";
          },
        },
      },
    },
    css: {
      transformer: "lightningcss",
      lightningcss: {
        targets: { chrome: 90 << 16, safari: 14 << 16 }
      }
    }
  };
});
