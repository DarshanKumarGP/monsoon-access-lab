import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e", timeout: 45000, workers: 1,
  use: { baseURL: "http://127.0.0.1:4173", headless: true, viewport: { width: 1440, height: 1000 },
    channel: process.platform === "win32" ? "chrome" : undefined,
    screenshot: "only-on-failure", trace: "retain-on-failure" },
  webServer: { command: "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173", reuseExistingServer: !process.env.CI }
});
