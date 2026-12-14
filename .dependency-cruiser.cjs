/**
 * Architecture test (docs/06-arquitetura.md §2, CLAUDE.md rules 1, 5, 6 and 7).
 * Dependencies only point down: ui -> (exercises, lessons, audio, progress) -> core;
 * progress -> platform. core imports nothing outside itself.
 * @type {import('dependency-cruiser').IConfiguration}
 */
module.exports = {
  forbidden: [
    {
      name: 'core-is-pure',
      comment:
        'src/core is pure TypeScript: no other app layer, no npm package and no Node built-in.',
      severity: 'error',
      from: { path: '^src/core/', pathNot: '\\.test\\.ts$' },
      to: { pathNot: ['^src/core/'] },
    },
    {
      name: 'core-tests-only-vitest',
      comment: 'Core unit tests may use Vitest, and nothing else from outside core.',
      severity: 'error',
      from: { path: '^src/core/.*\\.test\\.ts$' },
      to: { pathNot: ['^src/core/', '^node_modules/vitest/'] },
    },
    {
      name: 'exercises-only-core',
      comment:
        'The exercise engine depends only on core. Sound is orchestrated by ui (06-arquitetura §3.2).',
      severity: 'error',
      from: { path: '^src/exercises/' },
      to: { path: '^src/', pathNot: ['^src/(exercises|core)/'] },
    },
    {
      name: 'lessons-only-core',
      comment: 'The lesson loader depends on core and on data files in content/.',
      severity: 'error',
      from: { path: '^src/lessons/' },
      to: { path: '^src/', pathNot: ['^src/(lessons|core)/'] },
    },
    {
      name: 'audio-only-core',
      comment: 'audio does not go through platform (06-arquitetura §2).',
      severity: 'error',
      from: { path: '^src/audio/' },
      to: { path: '^src/', pathNot: ['^src/(audio|core)/'] },
    },
    {
      name: 'progress-only-core-and-platform',
      severity: 'error',
      from: { path: '^src/progress/' },
      to: { path: '^src/', pathNot: ['^src/(progress|core|platform)/'] },
    },
    {
      name: 'platform-is-a-leaf',
      comment: 'platform/ is the boundary with the environment; it does not use the app layers.',
      severity: 'error',
      from: { path: '^src/platform/' },
      to: { path: '^src/', pathNot: ['^src/(platform|core)/'] },
    },
    {
      name: 'platform-implementation-only-in-entry',
      comment:
        'The app depends on the PlatformServices contract; only the entry point picks an implementation.',
      severity: 'error',
      from: { path: '^src/', pathNot: ['^src/platform/', '^src/main\\.tsx$', '\\.test\\.tsx?$'] },
      to: { path: '^src/platform/[^/]+/' },
    },
    {
      name: 'memory-platform-only-in-tests',
      comment: 'The in-memory platform loses the data on close; it exists for tests.',
      severity: 'error',
      from: { path: '^src/', pathNot: ['^src/platform/memory/', '\\.test\\.tsx?$'] },
      to: { path: '^src/platform/memory/' },
    },
    {
      name: 'audio-implementation-only-in-entry',
      comment:
        'The app depends on the AudioEngine contract; only the entry point picks one (ADR-0006).',
      severity: 'error',
      from: { path: '^src/', pathNot: ['^src/audio/', '^src/main\\.tsx$', '\\.test\\.tsx?$'] },
      to: { path: '^src/audio/[^/]+/' },
    },
    {
      name: 'shell-only-in-platform-desktop',
      comment: 'Desktop shell modules stay behind PlatformServices (ADR-0007).',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/platform/desktop/' },
      to: { path: '(^|/)(electron|@tauri-apps)(/|$)' },
    },
    {
      name: 'score-library-only-in-ui-score',
      comment: 'alphaTab stays behind ScoreRenderer, in one file (ADR-0005).',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/ui/score/alphatab-renderer\\.ts$' },
      to: { path: '(^|/)@coderline/alphatab(/|$)' },
    },
    {
      name: 'only-entry-uses-ui',
      comment: 'Nothing below the UI may import it.',
      severity: 'error',
      from: { path: '^src/', pathNot: ['^src/ui/', '^src/main\\.tsx$'] },
      to: { path: '^src/ui/' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'no-test-code-in-app',
      comment: 'Application code must not import test files.',
      severity: 'error',
      from: { pathNot: '\\.test\\.tsx?$|^src/setup-tests\\.ts$' },
      to: { path: '\\.test\\.tsx?$' },
    },
    {
      name: 'no-dev-deps-in-app',
      comment: 'Application code must not import devDependencies.',
      severity: 'error',
      from: { path: '^src/', pathNot: '\\.test\\.tsx?$|^src/setup-tests\\.ts$' },
      to: { dependencyTypes: ['npm-dev'], dependencyTypesNot: ['type-only'] },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.app.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      extensions: ['.ts', '.tsx', '.js', '.json'],
    },
  },
};
