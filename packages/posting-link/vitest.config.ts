import { defineProject } from "vitest/config";

export default defineProject({
  test: { name: "posting-link", include: ["src/**/*.test.ts"] },
});
