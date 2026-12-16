// @ts-check
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Storage APIs only the web platform layer may touch (CLAUDE.md, rule 7). */
const platformGlobals = ['localStorage', 'sessionStorage', 'indexedDB'].map((name) => ({
  name,
  message: 'Use PlatformServices (src/platform/) instead of browser storage directly.',
}));

/** Where the candidate desktop shells (ADR-0007) expose their bridge on the window. */
const shellGlobals = ['electron', '__TAURI__'];

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'node_modules', 'spike', 'build', 'release']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // docs/10-convencoes.md: use the logger module, no loose console calls.
      'no-console': 'error',
      'no-restricted-globals': ['error', ...platformGlobals],
      'no-restricted-properties': [
        'error',
        ...['window', 'globalThis', 'self'].flatMap((object) => [
          ...platformGlobals.map(({ name, message }) => ({ object, property: name, message })),
          ...shellGlobals.map((property) => ({
            object,
            property,
            message: 'Use PlatformServices (src/platform/) instead of the desktop shell directly.',
          })),
        ]),
      ],
    },
  },
  {
    files: ['src/**/*.tsx'],
    extends: [reactHooks.configs.flat['recommended-latest']],
  },
  {
    // The implementations of PlatformServices are the one place allowed to use storage and the
    // desktop shell's bridge (US-1104).
    files: ['src/platform/web/**/*.ts', 'src/platform/desktop/**/*.ts'],
    rules: { 'no-restricted-globals': 'off', 'no-restricted-properties': 'off' },
  },
  {
    files: ['*.js'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  prettier,
]);
