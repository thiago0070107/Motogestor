import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { fileURLToPath } from "node:url";

const runtime = fileURLToPath(new URL("./src/lib/icones-jsx-runtime.js", import.meta.url));
const devRuntime = fileURLToPath(new URL("./src/lib/icones-jsx-dev-runtime.js", import.meta.url));

export default defineConfig(({ mode }) => ({
  // "npm run build:arquivo-unico" gera um único index.html (abre direto no celular, sem servidor)
  plugins: [react({ jsxImportSource: "@icones" }), ...(mode === "arquivo-unico" ? [viteSingleFile()] : [])],
  resolve: {
    alias: {
      "@icones/jsx-runtime": runtime,
      "@icones/jsx-dev-runtime": devRuntime,
    },
  },
  build: {
    outDir: mode === "arquivo-unico" ? "dist-arquivo-unico" : "dist",
    rollupOptions: mode === "arquivo-unico" ? {} : {
      output: { manualChunks: { react: ["react", "react-dom"], supabase: ["@supabase/supabase-js"], icones: ["lucide-react"] } },
    },
  },
}));
