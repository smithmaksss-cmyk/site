// Готовит админку: кладёт Sveltia CMS, русский перевод и шрифты в public/admin,
// чтобы админка не зависела от зарубежных CDN (unpkg, jsdelivr).
import { cp, mkdir, readFile, rm, writeFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const cms = join(root, 'node_modules/@sveltia/cms');
const out = join(root, 'public/admin');

await rm(out, { recursive: true, force: true });
await mkdir(join(out, 'fonts'), { recursive: true });
await mkdir(join(out, 'locales'), { recursive: true });

let js = await readFile(join(cms, 'dist/sveltia-cms.js'), 'utf8');

const fonts = [
  [/https:\/\/cdn\.jsdelivr\.net\/fontsource\/fonts\/source-sans-3:vf@[\d.]+\/latin-wght-normal\.woff2/g, '@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-normal.woff2', 'source-sans.woff2'],
  [/https:\/\/cdn\.jsdelivr\.net\/fontsource\/fonts\/source-sans-3:vf@[\d.]+\/latin-wght-italic\.woff2/g, '@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-italic.woff2', 'source-sans-italic.woff2'],
  [/https:\/\/cdn\.jsdelivr\.net\/fontsource\/fonts\/noto-mono@[\d.]+\/latin-400-normal\.woff2/g, '@fontsource/noto-mono/files/noto-mono-latin-400-normal.woff2', 'noto-mono.woff2'],
  [/https:\/\/cdn\.jsdelivr\.net\/fontsource\/fonts\/material-symbols-outlined:vf@[\d.]+\/latin-wght-normal\.woff2/g, '@fontsource-variable/material-symbols-outlined/files/material-symbols-outlined-icons-wght-normal.woff2', 'icons.woff2'],
];
for (const [re, from, name] of fonts) {
  if (!re.test(js)) console.warn(`[admin] не найден адрес шрифта ${name}: проверьте после обновления CMS`);
  js = js.replace(re, `fonts/${name}`);
  await cp(join(root, 'node_modules', from), join(out, 'fonts', name));
}
const localeUrl = /https:\/\/unpkg\.com\/@sveltia\/cms@[\d.]+\/locales/g;
if (!localeUrl.test(js)) console.warn('[admin] не найден адрес перевода: проверьте после обновления CMS');
js = js.replace(localeUrl, 'locales');
// Транслитерация русских названий в адреса страниц
if (!/\w+\(`@sindresorhus\/transliterate`,`index\.js`\)/.test(js)) console.warn('[admin] не найдена транслитерация: проверьте после обновления CMS');
js = js.replace(/\w+\(`@sindresorhus\/transliterate`,`index\.js`\)/g, 'import(new URL(`vendor/transliterate/index.js`,document.baseURI).href)');
await cp(join(root, 'node_modules/@sindresorhus/transliterate'), join(out, 'vendor/transliterate'), { recursive: true, filter: (p) => !/\.(d\.ts|md)$/.test(p) });
await writeFile(join(out, 'sveltia-cms.js'), js);

for (const f of await readdir(join(cms, 'locales'))) await cp(join(cms, 'locales', f), join(out, 'locales', f));
await cp(join(cms, 'dist/chunks'), join(out, 'chunks'), { recursive: true, filter: (p) => !p.endsWith('.map') });

await writeFile(join(out, 'index.html'), `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Админка сайта</title>
<link href="config.yml" type="application/yaml" rel="cms-config-url">
</head>
<body>
<script>
// Русский интерфейс по умолчанию на любом устройстве
try { Object.defineProperty(navigator, 'languages', { get: () => ['ru'] }); Object.defineProperty(navigator, 'language', { get: () => 'ru' }); } catch (e) {}
</script>
<script src="sveltia-cms.js"></script>
</body>
</html>
`);
console.log('[admin] готово');
