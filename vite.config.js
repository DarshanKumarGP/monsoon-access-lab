import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { rolldown } from "rolldown";
import { createRequire } from "node:module";

// Bundle the map worker into the same offline artifact, including its imports.
// MapLibre 6 accepts a worker URL rather than a custom Worker constructor.
function inlineMapWorker() {
  let compiled;
  return { name: "inline-map-worker", resolveId(id) { if (id === "virtual:map-worker-url") return "\0" + id; },
    async load(id) {
      if (id !== "\0virtual:map-worker-url") return;
      if (!compiled) compiled = (async () => {
        const bundle = await rolldown({ input: createRequire(import.meta.url).resolve("maplibre-gl/dist/maplibre-gl-worker.mjs") });
        try {
          const result = await bundle.generate({ format: "es", minify: true });
          return "export default " + JSON.stringify("data:text/javascript;base64," + Buffer.from(result.output[0].code).toString("base64"));
        } finally { await bundle.close(); }
      })();
      return compiled;
    }
  };
}

export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: mode === "offline" ? [react(), inlineMapWorker(), viteSingleFile()] : [react(), inlineMapWorker()],
  build: mode === "offline" ? { outDir: "dist-offline" } : {}
}));
