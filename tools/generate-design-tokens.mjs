import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../src/styles/', import.meta.url);
const tokens = JSON.parse(readFileSync(new URL('tokens.json', root), 'utf8'));
const header = '/* Généré depuis tokens.json : npm run tokens:generate. */\n';
writeFileSync(
  new URL('_colors.scss', root),
  header +
    ':root {\n' +
    Object.entries(tokens)
      .map(([name, value]) => `  --binov-${name}: ${value};`)
      .join('\n') +
    '\n}\n',
);
writeFileSync(
  new URL('_colors.less', root),
  header +
    Object.entries(tokens)
      .map(([name, value]) => `@binov-${name}: ${value};`)
      .join('\n') +
    '\n',
);
