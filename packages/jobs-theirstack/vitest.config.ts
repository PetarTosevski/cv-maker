import { defineProject } from "vitest/config";

export default defineProject({
  test: { name: "jobs-theirstack", include: ["src/**/*.test.ts"] },
});
