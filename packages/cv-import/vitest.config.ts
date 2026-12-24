import { defineProject } from "vitest/config";

export default defineProject({
  test: { name: "cv-import", include: ["src/**/*.test.ts"] },
});
