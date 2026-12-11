import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse as parseMarkup } from '@astrojs/compiler-rs';
import { parse as parseCss, walk as walkCss } from 'css-tree';
import { decodeHTMLAttribute } from 'entities';
import { catalog } from '../src/data/catalog.ts';
import { siteUrl, socialImage } from '../src/data/site.ts';

const site = new URL(siteUrl);
const sitemapUrl = new URL('sitemap.xml', site).href;
const imageUrl = new URL(socialImage.path, site).href;
const seoValues = {
  canonical: siteUrl,
  'og:url': siteUrl,
  'og:image': imageUrl,
  'og:image:width': String(socialImage.width),
  'og:image:height': String(socialImage.height),
  'og:image:alt': socialImage.alt,
  'Organization.url': siteUrl,
};
const externalLinks = new Set([...catalog.contacts.map(({ url }) => url), catalog.instagram.url]);
const publicFiles = new Set([
  'index.html',
  'robots.txt',
  'sitemap.xml',
  'fonts/cormorant-garamond-cyrillic.woff2',
  'fonts/cormorant-garamond-latin.woff2',
  'fonts/manrope-cyrillic.woff2',
  'fonts/manrope-latin.woff2',
  'fonts/manrope-latin-ext.woff2',
  'fonts/cormorantgaramond-OFL.txt',
  'fonts/manrope-OFL.txt',
  'images/brand/favicon.svg',
  'images/brand/logo-dark.svg',
  'images/brand/logo-light.svg',
  socialImage.path.slice(1),
  'images/messengers/max.svg',
  'images/messengers/telegram.svg',
  'images/messengers/whatsapp.svg',
]);
const imageNames = new Set(readdirSync(new URL('../src/assets/images/', import.meta.url), { recursive: true })
  .filter(path => path.endsWith('.webp'))
  .map(path => basename(path, '.webp')));

const internalMarker = /@vite\/client|astro-dev-toolbar|\b(?:dev[-_](?:only|placeholder)|photo[-_]placeholder|telegram[-_]avatar|handoff-v07|price-cards)\b|(?:^|\/)references(?:\/|$)/i;
const placeholderText = /здесь будет (?:фото|портрет)|фото (?:скоро появится|будет добавлено)/i;
const networkApi = /^(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|WebTransport|RTCPeerConnection|serviceWorker|importScripts|Worker|SharedWorker|cookie|cookieStore|localStorage|sessionStorage|indexedDB|gtag|ga|dataLayer|fbq|ym)$/;
const urlAttributes = new Set(['href', 'xlink:href', 'src', 'poster', 'data', 'background', 'action', 'formaction']);
const remoteLiteral = /^(?:https?:|wss?:|\/\/)/i;
const transparentPixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

function* walkAst(node) {
  if (!node || typeof node !== 'object') return;
  if (typeof node.type === 'string') yield node;
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const child of value) yield* walkAst(child);
    } else {
      yield* walkAst(value);
    }
  }
}

function isGeneratedAsset(path) {
  const match = /^_astro\/([\w-]+)\.([\w-]+)\.(css|js|webp)$/.exec(path);
  return !!match && (match[3] !== 'webp' || imageNames.has(match[1]));
}

export function inspectDist(root) {
  root = resolve(root);
  const issues = new Set();
  const files = new Set();
  const idsByFile = new Map();
  const anchors = [];
  const report = (path, message) => issues.add(`${path}: ${message}`);

  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    const absolute = join(entry.parentPath, entry.name);
    const path = relative(root, absolute).split(sep).join('/');
    if (entry.isDirectory()) {
      if (!['_astro', 'fonts', 'images', 'images/brand', 'images/messengers'].includes(path)) {
        report(path, 'непубличная директория');
      }
    } else if (!entry.isFile() || internalMarker.test(path) || (!publicFiles.has(path) && !isGeneratedAsset(path))) {
      report(path, 'непубличный файл или dev-заглушка');
    } else {
      files.add(path);
      if (statSync(absolute).size === 0) report(path, 'пустой ресурс');
    }
  }
  if (!files.has('index.html')) report('index.html', 'отсутствует HTML production-сборки');
  for (const path of ['robots.txt', 'sitemap.xml', socialImage.path.slice(1)]) {
    if (!files.has(path)) report(path, 'отсутствует SEO-ресурс production-сборки');
  }

  function checkUrl(raw, path, context, { navigation = false } = {}) {
    const value = raw.trim();
    if (!value) {
      report(path, `пустая ссылка (${context})`);
      return;
    }
    const url = URL.parse(value, new URL(path, site));
    if (!url || url.origin !== site.origin || /^(?:[a-z][\w+.-]*:|\/\/)/i.test(value)) {
      if (!navigation || !externalLinks.has(value)) report(path, `внешний или недопустимый URL (${context}) — ${value}`);
      return;
    }

    let target;
    let fragment;
    try {
      target = decodeURIComponent(url.pathname.slice(1)) || 'index.html';
      fragment = decodeURIComponent(url.hash.slice(1));
    } catch {
      report(path, `некорректный URL (${context}) — ${value}`);
      return;
    }
    if (!files.has(target)) {
      report(path, `локальный ресурс отсутствует (${context}) — ${value}`);
    } else if (fragment && /\.(?:html|svg)$/.test(target)) {
      anchors.push({ path, target, fragment, value });
    }
  }

  function checkStyles(css, path, context = 'stylesheet') {
    const ast = parseCss(css, { context, parseCustomProperty: true });
    walkCss(ast, node => {
      if (node.type === 'Url') checkUrl(node.value, path, 'CSS url()');
      if (node.type === 'Atrule' && node.name.toLowerCase() === 'import') {
        const first = node.prelude?.children?.first;
        if (first?.type === 'String') checkUrl(first.value, path, 'CSS @import');
      }
      if (node.type === 'Function' && /^(?:-webkit-)?image-set$/i.test(node.name)) {
        for (const item of node.children) {
          if (item.type === 'String') checkUrl(item.value, path, 'CSS image-set()');
        }
      }
    });
  }

  function checkScript(program, path) {
    for (const node of walkAst(program)) {
      const identifier = node.name ?? node.value;
      if (typeof identifier === 'string' && networkApi.test(identifier)) {
        report(path, `сетевой API, хранилище или трекер в JavaScript — ${identifier}`);
      }
      if (node.type === 'Literal' && typeof node.value === 'string' && remoteLiteral.test(node.value)) {
        report(path, `внешний URL в JavaScript — ${node.value}`);
      }
      if (node.type === 'TemplateElement' && remoteLiteral.test(node.value.cooked ?? '')) {
        report(path, `внешний URL в шаблоне JavaScript — ${node.value.cooked}`);
      }
      if (['ImportDeclaration', 'ImportExpression', 'ExportAllDeclaration', 'ExportNamedDeclaration'].includes(node.type) &&
          node.source) {
        const specifier = node.source.value;
        if (typeof specifier !== 'string' || !/^(?:\/|\.\/|\.\.\/)/.test(specifier)) {
          report(path, 'ожидался статический путь к локальному модулю JavaScript');
        } else {
          checkUrl(specifier, path, 'импорт JavaScript');
        }
      }
    }
  }

  function checkMarkup(markup, path) {
    const { ast, diagnostics } = parseMarkup(markup);
    for (const diagnostic of diagnostics) report(path, `ошибка разбора разметки — ${diagnostic.text ?? diagnostic.message}`);
    const ids = new Set();
    const seo = new Map(Object.keys(seoValues).map(key => [key, []]));
    idsByFile.set(path, ids);

    for (const node of walkAst(ast)) {
      if (node.type === 'AstroScript') checkScript(node.program, path);
      if (node.type === 'JSXText' && placeholderText.test(node.value)) report(path, 'текст dev-заглушки');
      if (node.type !== 'JSXElement') continue;

      const { name, attributes } = node.openingElement;
      const tag = name.name?.toLowerCase();
      const attrs = new Map(attributes.filter(attr => attr.type === 'JSXAttribute').map(attr => {
        const key = attr.name.type === 'JSXNamespacedName' ? `${attr.name.namespace.name}:${attr.name.name.name}` : attr.name.name;
        return [key.toLowerCase(), decodeHTMLAttribute(String(attr.value?.value ?? ''))];
      }));

      if (['base', 'object', 'embed', 'iframe'].includes(tag) ||
          (tag === 'meta' && attrs.get('http-equiv')?.toLowerCase() === 'refresh') ||
          (tag === 'form' && attrs.get('method')?.toLowerCase() !== 'dialog')) {
        report(path, `недопустимый элемент <${tag}>`);
      }
      if (tag === 'style') checkStyles(node.children.map(child => child.value ?? '').join(''), path);
      const canonical = path === 'index.html' && tag === 'link' && attrs.get('rel')?.toLowerCase() === 'canonical';
      if (canonical) seo.get('canonical').push(attrs.get('href'));
      if (tag === 'meta' && attrs.get('property')?.startsWith('og:')) {
        seo.get(attrs.get('property'))?.push(attrs.get('content'));
      }
      if (tag === 'script' && attrs.get('type') === 'application/ld+json') {
        try {
          const schema = JSON.parse(node.children.map(child => child.value ?? '').join(''));
          if (schema?.['@type'] === 'Organization') seo.get('Organization.url').push(schema.url);
        } catch {
          report(path, 'некорректный JSON-LD');
        }
      }
      if (attrs.has('id')) {
        const id = attrs.get('id');
        if (ids.has(id)) report(path, `повторяющийся HTML ID — ${id}`);
        ids.add(id);
      }

      for (const [key, value] of attrs) {
        if (key === 'ping' || key.startsWith('on')) report(path, `недопустимый атрибут ${key}`);
        if (key === 'data-dev-placeholder' || key === 'data-dev-only' ||
            (['id', 'class', 'alt', 'title'].includes(key) && (internalMarker.test(value) || placeholderText.test(value)))) {
          report(path, 'маркер dev-заглушки');
        }
        if (urlAttributes.has(key) && !(canonical && key === 'href')) {
          checkUrl(value, path, `<${tag} ${key}>`, {
            navigation: tag === 'a' && key === 'href',
          });
        }
        if (key === 'srcset' || key === 'imagesrcset') {
          // Hero uses this inline pixel to avoid downloading photos hidden on narrow screens.
          if (tag === 'source' && key === 'srcset' && attrs.has('media') && value === transparentPixel) continue;
          for (const candidate of value.split(',')) {
            const [url] = candidate.trim().split(/\s+/);
            checkUrl(url, path, key);
          }
        }
        if (key === 'style') checkStyles(value, path, 'declarationList');
        if ((tag === 'image' || key === 'fill' || key === 'filter' || key === 'mask' || key === 'clip-path') &&
            /^url\(/i.test(value)) checkStyles(value, path, 'value');
      }
    }

    if (path === 'index.html') {
      for (const [key, expected] of Object.entries(seoValues)) {
        const values = seo.get(key);
        if (values.length !== 1 || values[0] !== expected) {
          report(path, `ожидалось одно корректное значение ${key} — ${expected}`);
        }
      }
    }
  }

  for (const path of files) {
    if (!/\.(?:html|svg|css|js|xml|txt)$/.test(path)) continue;
    const source = readFileSync(join(root, path), 'utf8');
    if (internalMarker.test(source)) report(path, 'ссылка на внутренние материалы или dev-заглушку');
    try {
      if (/\.(?:html|svg)$/.test(path)) checkMarkup(source, path);
      if (path.endsWith('.css')) checkStyles(source, path);
      if (path.endsWith('.js')) checkMarkup(`<script>${source}</script>`, path);
      if (path === 'robots.txt') {
        const sitemaps = [...source.matchAll(/^Sitemap:[ \t]*([^\s]+)[ \t]*\r?$/gim)];
        if (sitemaps.length !== 1 || sitemaps[0][1] !== sitemapUrl) {
          report(path, `ожидалась одна директива Sitemap — ${sitemapUrl}`);
        }
      }
      if (path === 'sitemap.xml') {
        const sitemap = /^\s*(?:<\?xml [^?]+\?>\s*)?<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">\s*<url>\s*<loc>([^<]+)<\/loc>\s*<\/url>\s*<\/urlset>\s*$/.exec(source);
        if (sitemap?.[1] !== siteUrl) report(path, `карта сайта должна содержать один URL — ${siteUrl}`);
      }
    } catch (error) {
      report(path, `не удалось проверить содержимое — ${error.message}`);
    }
  }

  for (const { path, target, fragment, value } of anchors) {
    if (!idsByFile.get(target)?.has(fragment)) report(path, `якорь отсутствует — ${value}`);
  }
  return { fileCount: files.size, issues: [...issues].sort() };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const root = fileURLToPath(new URL('../dist', import.meta.url));
    const { fileCount, issues } = inspectDist(root);
    if (issues.length) {
      console.error(issues.join('\n'));
      process.exitCode = 1;
    } else {
      console.log(`dist: проверено файлов — ${fileCount}`);
    }
  } catch (error) {
    console.error(`dist: ${error.message}`);
    process.exitCode = 1;
  }
}
