import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) => ({
  server: {
    host: "0.0.0.0",
    port: 3000,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  // Swiss Ephemeris loads its .wasm/.data relative to its own module file;
  // keep it unbundled in dev (served from node_modules) — prod copies live in public/wasm.
  optimizeDeps: { exclude: ["swisseph-wasm"] },
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: [
      { find: "@", replacement: path.resolve(__dirname, "./src") },
      // Dev-only: route JSX through React.createElement so why-did-you-render
      // (src/wdyr.ts) can track renders. See src/wdyr-jsx-runtime.ts.
      ...(mode === "development"
        ? [
            {
              find: /^react\/jsx-dev-runtime$/,
              replacement: path.resolve(__dirname, "./src/wdyr-jsx-runtime.ts"),
            },
          ]
        : []),
    ],
  },
}));
