import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

// tests/setup.ts is created by the platform-core task. Until it lands the
// config tests must still run, so the file is optional here.
const setupFile = resolve(__dirname, 'tests/setup.ts');

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'src/**/__tests__/**/*.test.ts'],
    passWithNoTests: true,
    setupFiles: existsSync(setupFile) ? [setupFile] : [],
    // Suites share one test database and one Redis: files run one at a time.
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
