import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const workspaceRoot = fileURLToPath(new URL('../', import.meta.url));
const ignored = new Set(['node_modules', 'dist', '.angular', '.git', 'coverage', 'out-tsc']);

export function filesBelow(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (ignored.has(entry.name)) return [];
    const path = resolve(directory, entry.name);
    return entry.isDirectory() ? filesBelow(path) : [path];
  });
}

// Contrôle structurel limité ; TypeScript et le compilateur Angular contrôlent le code.
export function importViolations(path, specifier, root = workspaceRoot) {
  const file = relative(root, path).replaceAll('\\', '/');
  const errors = [];
  if (specifier.startsWith('@binov/')) errors.push('Ancien alias de bibliothèque interdit.');
  if (!specifier.startsWith('.')) return errors;
  const target = relative(root, resolve(dirname(path), specifier)).replaceAll('\\', '/');
  const feature = file.match(/^src\/app\/features\/([^/]+)\//)?.[1];
  const targetFeature = target.match(/^src\/app\/features\/([^/]+)\//)?.[1];
  if (feature && targetFeature && feature !== targetFeature) {
    errors.push('Communiquer entre espaces par routing ou services communs, sans import direct.');
  }
  if (/^src\/app\/(core|shared)\//.test(file) && /^src\/app\/(features|layouts)\//.test(target)) {
    errors.push('Core et shared ne doivent pas importer les fonctionnalités ou layouts.');
  }
  if (file.startsWith('src/app/shared/') && target.startsWith('src/app/core/')) {
    errors.push('Shared reste indépendant des services globaux et des habilitations.');
  }
  return errors;
}

export function checkWorkspace(root = workspaceRoot) {
  const errors = [];
  const config = JSON.parse(readFileSync(resolve(root, 'angular.json'), 'utf8'));
  const names = Object.keys(config.projects);
  if (names.length !== 1 || config.projects[names[0]]?.projectType !== 'application') {
    errors.push('Une seule application Angular est attendue.');
  }
  if (existsSync(resolve(root, 'projects')))
    errors.push('Ancienne restructuration projects/ encore présente.');
  for (const file of filesBelow(root)) {
    const short = relative(root, file).replaceAll('\\', '/');
    if (short.endsWith('/package.json')) errors.push(`${short}: manifeste imbriqué interdit.`);
    if (!/\.(?:ts|mjs|json|scss|less|html|md)$/.test(file)) continue;
    const source = readFileSync(file, 'utf8');
    if (!source.endsWith('\n')) errors.push(`${short}: saut de ligne final manquant.`);
    if (/[^\S\r\n]+$/m.test(source)) errors.push(`${short}: espaces en fin de ligne.`);
    if (!/\.ts$/.test(file)) continue;
    for (const match of source.matchAll(
      /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"]([^'"]+)['"]/g,
    )) {
      for (const error of importViolations(file, match[1], root)) errors.push(`${short}: ${error}`);
    }
  }
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errors = checkWorkspace();
  if (errors.length) {
    errors.forEach((error) => console.error(error));
    process.exitCode = 1;
  } else {
    console.log('Application unique, frontières d’import et hygiène des fichiers : OK.');
  }
}
