import react from "@vitejs/plugin-react-swc";
import autoprefixer from "autoprefixer";
import { existsSync } from "fs";
import path from "path";
import tailwindcss from "tailwindcss";
import { defineConfig, type Plugin } from "vite";

const own = path.resolve(__dirname, "src");
const shared = path.resolve(__dirname, "../src");

/** "@/x" is this version's own file when it has one, and the shared one otherwise. */
const ownFirst: Plugin = {
  name: "own-first",
  enforce: "pre",
  resolveId(id) {
    if (!id.startsWith("@/")) return null;
    for (const root of [own, shared]) {
      for (const end of ["", ".ts", ".tsx"]) {
        const file = path.join(root, id.slice(2) + end);
        if (path.extname(file) && existsSync(file)) return file;
      }
    }
    return null;
  },
};

// Built after the main site, into a folder of it. It has no service worker of its own.
export default defineConfig({
  root: __dirname,
  base: "/v2/",
  plugins: [ownFirst, react()],
  css: { postcss: { plugins: [tailwindcss({ config: path.resolve(__dirname, "tailwind.config.ts") }), autoprefixer()] } },
  build: { outDir: path.resolve(__dirname, "../dist/v2"), emptyOutDir: true },
});
