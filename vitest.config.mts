import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "server-only": resolve(process.cwd(), "tests/mocks/server-only.ts"),
      "@/modules/auth/server/authorization": resolve(process.cwd(), "tests/mocks/authorization.ts"),
      "@/modules/auth/services/access-queries": resolve(process.cwd(), "tests/mocks/authorization.ts"),
      "@/modules/auth/server/audit": resolve(process.cwd(), "tests/mocks/audit.ts"),
      "@/modules/auth": resolve(process.cwd(), "tests/mocks/auth.ts"),
      "@": resolve(process.cwd(), "src"),
    },
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}", "tests/integration/**/*.test.{ts,tsx}"],
    env: {
      DATABASE_URL: "postgresql://test:test@localhost:5433/petora_test",
    },
  },
});
