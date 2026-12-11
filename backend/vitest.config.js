import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 45000,
    globalSetup: ['./tests/helpers/globalSetup.js'],
    include: ['tests/**/*.test.js'],
    coverage: {
      provider: 'v8',
      all: false,
      reporter: ['text', 'json-summary'],
      include: ['src/**/*.js'],
      exclude: ['src/server.js'],
    },
  },
});
