import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    root: fileURLToPath(new URL(".", import.meta.url)),
    globalSetup: ["./test/global-setup.ts"],
    fileParallelism: false,
    testTimeout: 20000,
  },
});
