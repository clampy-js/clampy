import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  publicDir: false,
  build: {
    lib: {
      entry: resolve(root, "src/index.js"),
      formats: ["es", "cjs"],
      fileName: (format) => (format === "es" ? "index.es.js" : "index.js")
    },
    rollupOptions: {
      external: ["react", "react-dom", "prop-types"],
      output: {
        exports: "auto",
        globals: {
          react: "React",
          "react-dom": "ReactDOM",
          "prop-types": "PropTypes"
        }
      }
    }
  }
});
