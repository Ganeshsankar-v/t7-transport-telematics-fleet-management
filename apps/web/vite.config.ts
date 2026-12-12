import react from '@vitejs/plugin-react';
import { coverageConfigDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      // Playwright specs and config run under `test:e2e`, not vitest.
      exclude: [...coverageConfigDefaults.exclude, 'e2e/**', 'playwright.config.ts'],
      // lcov feeds the Sonar step in ci-web.yml (coverage/lcov.info).
      reporter: ['text-summary', 'lcov'],
      // Thresholds reflect what the suite ACTUALLY achieves, rounded down — never
      // above the measured value (a fake gate) nor below it (silent regression),
      // as in apps/api/jest.config.js. Measured under vitest 5 (AST-aware v8 remapping,
      // which counts more branches than vitest 3 did on the same suite): lines 73.9%,
      // statements 71.9%, branches 62.0%, functions 65.9%. Lines and branches are short
      // of the 80%/70% rule, pinned at the current floor until more component tests land.
      thresholds: {
        lines: 73,
        statements: 71,
        branches: 62,
        functions: 65,
      },
    },
  },
});
