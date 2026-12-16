/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { APP_NAME } from './src/config/app.ts';
import { webManifest } from './src/config/web-manifest.ts';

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

/**
 * The version shown in the footer (US-1003, decision 71): the short hash of the commit that was
 * built. In the deploy workflow it is GITHUB_SHA, the merge commit on main; locally it is HEAD.
 * Without Git it says 'dev'.
 */
function buildVersion(): string {
  const sha = process.env['GITHUB_SHA'];
  if (sha) return sha.slice(0, 7);
  try {
    return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'dev';
  }
}

/**
 * Installing and offline use (US-1001, ADR-0011). The service worker keeps every file of the
 * build, and content/ is part of the bundle. A new version is fetched in the background and
 * used the next time the app opens: the page never reloads by itself in the middle of a lesson.
 */
const pwa = VitePWA({
  injectRegister: 'script-defer',
  manifest: webManifest(base),
  workbox: {
    // Said here because the plugin only sets them for one way of registering. Without them a
    // new version waits until every tab of the app is closed.
    skipWaiting: true,
    clientsClaim: true,
    globPatterns: ['**/*.{html,js,css,svg,png,woff2}'],
    // Alphabets that the app does not write in.
    globIgnores: ['**/*-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2'],
    cleanupOutdatedCaches: true,
  },
});

/**
 * `vite build --mode desktop` is the build for the desktop app (US-1102, ADR-0007): the same
 * app, without the service worker. Electron serves the files from the package, so there is
 * nothing to keep offline, and a service worker cannot register on its app:// origin (SP-04).
 */
export default defineConfig(({ mode }) => ({
  base,
  define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify(buildVersion()) },
  plugins: [react(), appNameInHtml(), ...(mode === 'desktop' ? [] : [pwa])],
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
        test: { name: 'desktop', environment: 'node', include: ['desktop/**/*.test.ts'] },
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
}));
