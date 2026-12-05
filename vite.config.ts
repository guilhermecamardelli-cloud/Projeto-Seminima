/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { APP_NAME } from './src/config/app.ts';

/** Puts the display name (from src/config/app.ts) into index.html. */
function appNameInHtml(): Plugin {
  return {
    name: 'seminima:app-name-in-html',
    transformIndexHtml: (html) => html.replaceAll('%APP_NAME%', APP_NAME),
  };
}

// BASE_PATH is set by the deploy workflow to the GitHub Pages subpath (ADR-0010).
// Locally it is '/'.
const base = process.env['BASE_PATH'] ?? '/';

export default defineConfig({
  base,
  plugins: [react(), appNameInHtml()],
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.test.ts'],
          exclude: ['src/ui/**'],
        },
      },
      {
        extends: true,
        test: {
          name: 'ui',
          environment: 'jsdom',
          include: ['src/ui/**/*.test.{ts,tsx}'],
          setupFiles: ['./src/setup-tests.ts'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/main.tsx', 'src/setup-tests.ts', 'src/**/*.d.ts'],
      // docs/09-plano-testes.md: >= 90% in src/core, >= 70% elsewhere.
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 70,
        statements: 70,
        'src/core/**': { lines: 90, functions: 90, branches: 90, statements: 90 },
      },
    },
  },
});
