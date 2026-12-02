import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: mode === "offline" ? [react(), viteSingleFile()] : [react()],
  build: mode === "offline" ? { outDir: "dist-offline" } : {}
}));
