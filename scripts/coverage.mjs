import { createWriteStream, globSync, mkdirSync } from 'node:fs';
import { relative } from 'node:path';
import { run } from 'node:test';
import { lcov, spec } from 'node:test/reporters';

mkdirSync('coverage', { recursive: true });

const sources = 'src/**/*.ts';
const tests = run({
  globPatterns: ['dist/test/*.test.js'],
  concurrency: true,
  coverage: true,
  // Node filters paths both before and after applying source maps.
  coverageIncludeGlobs: ['dist/src/**/*.js', sources],
});

tests.on('test:summary', ({ success }) => {
  if (!success) process.exitCode = 1;
});

// Node only reports loaded modules. Don't let an untested file disappear silently.
tests.on('test:coverage', ({ summary }) => {
  const reported = new Set(
    summary.files.map((file) => relative(summary.workingDirectory, file.path)),
  );
  const missing = globSync(sources, { exclude: ['**/*.d.ts'] }).filter(
    (file) => !reported.has(file),
  );
  if (missing.length > 0) {
    console.error(`Missing from coverage: ${missing.join(', ')}`);
    process.exitCode = 1;
  }
});

tests.compose(spec).pipe(process.stdout);
tests.compose(lcov).pipe(createWriteStream('coverage/lcov.info'));
