#!/usr/bin/env node
// Генератор темы: tokens/tokens.json (W3C Design Tokens) → src/theme/tokens.generated.ts.
// Единственный источник цветов, отступов и типографики — tokens.json. Файл темы руками не правится.
// Запуск: npm run tokens        — сгенерировать
//         npm run tokens:check  — проверить, что сгенерированный файл актуален (код выхода 1, если нет)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const SRC = resolve(here, '../../../tokens/tokens.json');
const OUT = resolve(here, '../src/theme/tokens.generated.ts');
const T = JSON.parse(readFileSync(SRC, 'utf8'));

function resolveRef(value) {
  let v = value;
  for (let i = 0; typeof v === 'string' && v.startsWith('{'); i++) {
    if (i > 10) throw new Error(`Цикл в ссылках токенов: ${value}`);
    let node = T;
    for (const key of v.slice(1, -1).split('.')) {
      node = node?.[key];
      if (node === undefined) throw new Error(`Нет токена: ${v}`);
    }
    v = node.$value;
  }
  return v;
}

const HEX = /^#[0-9A-Fa-f]{6}$/;
function theme(name) {
  const out = {};
  for (const [k, v] of Object.entries(T.theme[name])) {
    const hex = resolveRef(v.$value);
    if (!HEX.test(hex)) throw new Error(`theme.${name}.${k}: ожидался цвет #RRGGBB, получено ${hex}`);
    out[k] = hex.toUpperCase();
  }
  return out;
}

const px = (s) => {
  const n = Number(String(s).replace('px', ''));
  if (!Number.isFinite(n)) throw new Error(`Ожидались пиксели: ${s}`);
  return n;
};
const mapValues = (obj, fn) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, fn(v)]));

const typography = mapValues(T.typography, (t) => {
  const v = t.$value;
  return {
    family: String(v.fontFamily).includes('display') ? 'display' : 'text',
    weight: Number(v.fontWeight),
    size: px(v.fontSize),
    lineHeight: px(v.lineHeight),
    letterSpacing: px(v.letterSpacing),
    uppercase: v.textTransform === 'uppercase',
  };
});

const data = {
  light: theme('light'),
  dark: theme('dark'),
  brand: mapValues(T.color.brand, (v) => v.$value.toUpperCase()),
  space: mapValues(T.space, (v) => px(v.$value)),
  radius: mapValues(T.radius, (v) => px(v.$value)),
  size: mapValues(T.size, (v) => px(v.$value)),
  breakpoint: mapValues(T.breakpoint, (v) => px(v.$value)),
  duration: mapValues(T.motion.duration, (v) => Number(String(v.$value).replace('ms', ''))),
  typography,
};

const body = `// Сгенерировано scripts/generate-theme.mjs из tokens/tokens.json. Не править вручную.
/* eslint-disable */
export const tokens = ${JSON.stringify(data, null, 2)} as const;

export type ThemeName = 'light' | 'dark';
export type ColorRole = keyof typeof tokens.light;
export type TypeStyle = keyof typeof tokens.typography;
`;

if (process.argv.includes('--check')) {
  const current = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
  if (current !== body) {
    console.error('tokens.generated.ts устарел: выполните npm run tokens');
    process.exit(1);
  }
  console.log('tokens.generated.ts актуален');
} else {
  writeFileSync(OUT, body);
  console.log('записано: src/theme/tokens.generated.ts');
}
