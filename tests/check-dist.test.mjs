import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { inspectDist } from '../scripts/check-dist.mjs';
import { catalog } from '../src/data/catalog.ts';
import { socialImage } from '../src/data/site.ts';

const productionUrl = 'https://marusya-cake.ru/';
const ogImage = `${productionUrl}images/brand/og-card.jpg`;

const fixtures = {
  'index.html': `<!doctype html><html lang="ru"><head>
    <link rel="icon" type="image/svg+xml" href="/images/brand/favicon.svg">
    <link rel="canonical" href="${productionUrl}">
    <meta property="og:url" content="${productionUrl}">
    <meta property="og:image" content="${ogImage}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${socialImage.alt}">
    <script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","url":"${productionUrl}"}</script>
    <link rel="stylesheet" href="/_astro/index.Hash.css">
    <script type="module" src="/_astro/index.Hash.js"></script>
    </head><body>
    <main id="прайс"><a href="/index.html#%D0%BF%D1%80%D0%B0%D0%B9%D1%81">Прайс</a></main>
    <img src="/_astro/bento-01.Hash.webp" srcset="/_astro/bento-01.Hash.webp 240w">
    <a href="${catalog.contacts.find(({ id }) => id === 'telegram').url}">Написать</a>
    </body></html>`,
  '_astro/index.Hash.css': '@font-face{font-family:Manrope;src:url(../fonts/manrope-latin.woff2)}',
  '_astro/index.Hash.js': 'document.querySelector("main");',
  '_astro/bento-01.Hash.webp': 'fixture',
  'fonts/manrope-latin.woff2': 'fixture',
  'images/brand/favicon.svg': '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>',
  'images/brand/og-card.jpg': 'fixture',
  'robots.txt': `User-agent: *\nDisallow:\nSitemap: ${productionUrl}sitemap.xml\n`,
  'sitemap.xml': `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${productionUrl}</loc></url></urlset>`,
};

function withDist(t, files = {}, appendHtml = '') {
  const root = mkdtempSync(join(tmpdir(), 'marusya-dist-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, content] of Object.entries({
    ...fixtures,
    'index.html': fixtures['index.html'].replace('</body>', `${appendHtml}</body>`),
    ...files,
  })) {
    const target = join(root, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return root;
}

test('dist принимает SEO, локальные ресурсы, кодированный якорь и согласованную ссылку', t => {
  assert.deepEqual(inspectDist(withDist(t)), { fileCount: 9, issues: [] });
});

const invalidBuilds = [
  ['внутренние материалы', {
    'handoff-v07/CATALOG.json': '{}',
    'references/price-cards/bento.webp': 'fixture',
    'docs/BACKLOG.md': '# Backlog',
    '_astro/transport.AbCd.webp': 'fixture',
    '.env.production': 'EXAMPLE=fixture',
    'images/brand/draft.jpg': 'fixture',
  }, '', [/handoff-v07\/CATALOG\.json: непубличный/, /references\/price-cards\/bento\.webp: непубличный/,
    /docs\/BACKLOG\.md: непубличный/, /_astro\/transport\.AbCd\.webp: непубличный/,
    /\.env\.production: непубличный/, /images\/brand\/draft\.jpg: непубличный/]],
  ['dev-заглушки', { '_astro/photo-placeholder.Hash.webp': 'fixture' },
    '<p data-dev-placeholder>Фото скоро появится</p>', [/photo-placeholder\.Hash\.webp:.*dev-заглушка/, /index\.html: маркер dev-заглушки/]],
  ['отсутствующие ресурсы', { '_astro/index.Hash.css': 'a{background:url(../images/missing.svg)}' },
    '<img src="/_astro/bento-01.Hash.webp" srcset="/_astro/bento-01.Hash.webp 240w, /_astro/absent.webp 480w">',
    [/локальный ресурс отсутствует.*missing\.svg/, /локальный ресурс отсутствует.*absent\.webp/]],
  ['пустой ресурс', { 'fonts/manrope-latin.woff2': '' }, '', [/fonts\/manrope-latin\.woff2: пустой ресурс/]],
  ['дубли и битые якоря', {}, '<p id="прайс"></p><a href="#missing">Раздел</a>',
    [/повторяющийся HTML ID.*прайс/, /якорь отсутствует.*#missing/]],
  ['внешние ресурсы', { '_astro/index.Hash.css': '@import "//cdn.invalid/fonts.css";' },
    '<img src="&#47;&#47;cdn.invalid/cake.webp"><script src="https://t.me/margosharf"></script><a href="https://t.me/other">Чат</a>',
    [/CSS @import.*cdn\.invalid/, /<img src>.*cdn\.invalid/, /<script src>.*t\.me/, /<a href>.*t\.me\/other/]],
  ['ссылки-трекеры и аналитический код', { '_astro/index.Hash.js': 'navigator.sendBeacon("/collect");' },
    '<a href="#прайс" ping="/collect">Прайс</a><script>window["localStorage"].setItem("id", "example");</script>',
    [/JavaScript.*sendBeacon/, /недопустимый атрибут ping/, /JavaScript.*localStorage/]],
  ['битый импорт JavaScript', { '_astro/index.Hash.js': 'import("./missing.Hash.js");' }, '',
    [/локальный ресурс отсутствует.*missing\.Hash\.js/]],
  ['невалидный JSON-LD', {}, '<script type="application/ld+json">{"@context":}</script>',
    [/некорректный JSON-LD/]],
  ['неверные SEO-адреса', {
    'index.html': fixtures['index.html']
      .replace(`href="${productionUrl}"`, 'href="/"')
      .replace(`content="${productionUrl}"`, 'content="https://www.marusya-cake.ru/"')
      .replace(`content="${ogImage}"`, 'content="/images/brand/og-card.jpg"')
      .replace(`"url":"${productionUrl}"`, '"url":"http://marusya-cake.ru/"'),
    'robots.txt': `User-agent: *\nSitemap: ${productionUrl}sitemap-index.xml`,
    'sitemap.xml': fixtures['sitemap.xml'].replace(productionUrl, 'http://marusya-cake.ru/'),
  }, '', [/index\.html:.* canonical /, /index\.html:.* og:url /, /index\.html:.* og:image /,
    /index\.html:.* Organization\.url /, /robots\.txt:.* Sitemap /, /sitemap\.xml: карта сайта/]],
  ['дубли SEO и абсолютный URL вне метаданных', {},
    `<link rel="canonical" href="${productionUrl}"><script src="${productionUrl}_astro/index.Hash.js"></script>`,
    [/index\.html:.* canonical /, /<script src>.*marusya-cake\.ru/]],
];

for (const [name, files, html, diagnostics] of invalidBuilds) {
  test(`dist отклоняет ${name}`, t => {
    const { issues } = inspectDist(withDist(t, files, html));
    for (const message of diagnostics) assert.match(issues.join('\n'), message);
  });
}

test('dist требует изображение для карточки и карту сайта', t => {
  const root = withDist(t);
  rmSync(join(root, 'images/brand/og-card.jpg'));
  rmSync(join(root, 'sitemap.xml'));
  assert.deepEqual(inspectDist(root).issues, [
    'images/brand/og-card.jpg: отсутствует SEO-ресурс production-сборки',
    'sitemap.xml: отсутствует SEO-ресурс production-сборки',
  ]);
});

test('dist отклоняет символическую ссылку', t => {
  const root = withDist(t);
  symlinkSync('index.html', join(root, 'images-link.html'));
  assert.match(inspectDist(root).issues.join('\n'), /images-link\.html: непубличный файл/);
});
