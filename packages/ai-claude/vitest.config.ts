import { defineProject } from "vitest/config";

export default defineProject({
  test: { name: "ai-claude", include: ["src/**/*.test.ts"] },
});
