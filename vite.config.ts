import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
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
