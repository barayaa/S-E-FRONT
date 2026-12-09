import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  checkWorkspace,
  importViolations,
  workspaceRoot as root,
} from '../tools/check-workspace.mjs';

const json = (path) => JSON.parse(readFileSync(resolve(root, path), 'utf8'));

test('single application structure and file hygiene', () => assert.deepEqual(checkWorkspace(), []));

test('dependency checker rejects imports between spaces and reverse dependencies', () => {
  const path = resolve(root, 'src/app/features/platform-admin/home/page.ts');
  assert.ok(importViolations(path, '../../tenant-workspace/home/page').length);
  assert.ok(importViolations(path, '@binov/platform').length);
  assert.deepEqual(importViolations(path, '../../../core/services/app-configuration'), []);
  assert.ok(
    importViolations(
      resolve(root, 'src/app/shared/components/card.ts'),
      '../../features/platform-admin/page',
    ).length,
  );
  assert.ok(
    importViolations(
      resolve(root, 'src/app/core/services/session.ts'),
      '../../features/tenant-workspace/page',
    ).length,
  );
});

test('one build, one development server, and valid environment replacements', () => {
  const config = json('angular.json');
  assert.deepEqual(Object.keys(config.projects), ['suivie_front']);
  const targets = config.projects.suivie_front.architect;
  assert.equal(targets.serve.options.port, 4200);
  assert.equal(targets.build.options.browser, 'src/main.ts');
  assert.equal(targets.build.defaultConfiguration, 'production');
  assert.equal(targets.build.options.outputPath, 'dist/suivie_front');
  for (const item of targets.build.configurations.development.fileReplacements) {
    assert.ok(existsSync(resolve(root, item.replace)));
    assert.ok(existsSync(resolve(root, item.with)));
  }
  assert.equal(targets.test.builder, '@angular/build:unit-test');
});

test('SCSS and Less consume the canonical palette', () => {
  const base = 'src/styles/';
  const tokens = json(base + 'tokens.json');
  const scss = readFileSync(resolve(root, base + '_colors.scss'), 'utf8');
  const less = readFileSync(resolve(root, base + '_colors.less'), 'utf8');
  for (const [key, value] of Object.entries(tokens)) {
    assert.ok(scss.includes(`--binov-${key}: ${value};`));
    assert.ok(less.includes(`@binov-${key}: ${value};`));
  }
  assert.equal(tokens.primary, '#1f5fd6');
});

test('every local lazy import has a source file', () => {
  for (const path of [
    'src/app/app.routes.ts',
    'src/app/features/platform-admin/platform-admin.routes.ts',
    'src/app/features/tenant-workspace/tenant-workspace.routes.ts',
  ]) {
    const source = readFileSync(resolve(root, path), 'utf8');
    for (const match of source.matchAll(/import\('([^']+)'\)/g)) {
      const target = new URL(match[1] + '.ts', new URL('../' + path, import.meta.url));
      assert.ok(existsSync(target), `Missing ${target}`);
    }
  }
});

test('libraries and multi-application scripts have been removed', () => {
  const pkg = json('package.json');
  assert.equal(pkg.workspaces, undefined);
  assert.equal(pkg.devDependencies['ng-packagr'], undefined);
  assert.equal(json('tsconfig.json').compilerOptions.paths, undefined);
  assert.ok(
    !Object.keys(pkg.scripts).some((key) => /platform-admin|tenant-workspace|libs/.test(key)),
  );
});

test('all application TypeScript sources are included and test files excluded', () => {
  const config = json('tsconfig.app.json');
  assert.ok(config.include.includes('src/**/*.ts'));
  assert.ok(config.exclude.includes('src/**/*.spec.ts'));
});
