import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { catalog } from '../src/data/catalog.ts';
import { validateCatalog } from '../src/data/validate-catalog.ts';

const snapshot = JSON.parse(readFileSync(new URL('../handoff-v07/CATALOG.json', import.meta.url), 'utf8'));

test('рабочий каталог проходит валидацию', () => {
  assert.doesNotThrow(() => validateCatalog(catalog));
});

test('контакты, начинки и текст о Маргарите совпадают с согласованным снимком', () => {
  assert.deepEqual(catalog.contacts, snapshot.contacts);
  assert.deepEqual(catalog.fillings, snapshot.fillings.map(({ source, ...filling }) => filling));
  assert.equal(catalog.about.text, snapshot.about.text);
});

test('Instagram хранится отдельно от трёх ссылок для заказа', () => {
  assert.deepEqual(catalog.instagram, {
    label: '@marusya.cakess',
    url: 'https://www.instagram.com/marusya.cakess?hvrq=cHV0Z2ZmM3lqdzI=',
  });
});

test('прайс, декор, упаковка и категории сохраняют согласованные значения', () => {
  const { products, decor, packaging, galleryCategories } = catalog;
  assert.deepEqual(products.map(({ id, name }) => ({ id, name })),
    snapshot.products.map(({ id, name }) => ({ id, name })));
  for (const product of products.filter(({ id }) => id !== 'chocolates')) {
    const { source, note, price, priceType, priceUnit, ...fields } =
      snapshot.products.find(({ id }) => id === product.id);
    const displayFields = { 'bento': { shortName: 'Стандарт' }, 'bento-maxi': { shortName: 'Макси' } };
    assert.deepEqual(product, {
      ...fields,
      ...displayFields[product.id],
      price: { method: priceType, unit: priceUnit, amountRub: price },
    });
  }
  assert.deepEqual(decor.bento.included, snapshot.bentoIncludedDecor);
  assert.deepEqual(decor.bento.extras.map(({ name, note, price }) => ({
    name,
    price: price.amountRub ?? null,
    priceType: price.method,
    ...(note && { note }),
  })), snapshot.bentoExtras);
  assert.deepEqual(decor.largeCake.items, snapshot.largeCakeDecor.items);
  assert.equal(decor.largeCake.price.method, 'individual');
  assert.deepEqual(packaging.classic, { name: snapshot.packaging.options[0].name, included: true });
  assert.equal(packaging.premium.name, snapshot.packaging.options[1].name);
  assert.deepEqual(Object.fromEntries(packaging.premium.surcharges.map(({ productId, price }) =>
    [productId, price.amountRub])), snapshot.packaging.options[1].extraPrices);
  assert.deepEqual(packaging.bentoKit.items.map(({ name }) => name), snapshot.packaging.includedItems);
  assert.deepEqual(galleryCategories.map(({ id, name }) => ({ id, name })),
    snapshot.galleryCategories.map(({ id, name }) => ({ id, name })));
  assert.deepEqual(galleryCategories.map(({ sourcePhotoCount }) => sourcePhotoCount), [7, 7, 5, 6]);
});

test('получение заказа, хранение и брендинг совпадают с согласованным снимком', () => {
  const { pickup, shortPickup, courier, confectioner } = catalog.delivery;
  assert.deepEqual({ pickup, shortPickup, courier }, {
    pickup: snapshot.delivery.pickup,
    shortPickup: snapshot.delivery.shortPickup,
    courier: snapshot.delivery.courier,
  });
  const delivery = snapshot.delivery.confectioner;
  assert.equal(confectioner.minWeightGrams, delivery.minWeightGrams);
  assert.deepEqual(confectioner.price, { method: delivery.priceType, unit: delivery.priceUnit, amountRub: delivery.price });
  const { prepaymentPercent, cancellationOrRescheduleMinDaysBeforePickup, allergyNotice } = snapshot.orderPolicy;
  assert.deepEqual(catalog.orderPolicy, { prepaymentPercent, cancellationOrRescheduleMinDaysBeforePickup, allergyNotice });
  assert.deepEqual(catalog.transport, {
    rules: snapshot.transport.rules,
    productIds: snapshot.transport.shelfLifeAppliesTo,
  });
  assert.deepEqual(catalog.storage.temperatures, snapshot.storage.rules.map(({ productIds, temperatureC, dryPlace }) => ({
    productIds,
    temperatureC: [temperatureC.min, temperatureC.max],
    ...(dryPlace && { dryPlace }),
  })));
  assert.deepEqual(catalog.storage.shelfLives.find(({ unit }) => unit === 'hours'), {
    productIds: snapshot.transport.shelfLifeAppliesTo,
    duration: snapshot.transport.shelfLifeHours,
    unit: 'hours',
    startsAt: 'pickup',
  });
  for (const key of ['name', 'subtitle', 'tagline', 'logoFont', 'brandColor', 'milkColor']) {
    assert.equal(catalog.branding[key], snapshot.branding[key]);
  }
});

test('конфеты имеют две цены наборов и срок годности 30 дней', () => {
  const chocolates = catalog.products.find(({ id }) => id === 'chocolates');
  assert.ok(chocolates);
  assert.equal(chocolates.minQuantity, 9);
  assert.deepEqual(chocolates.sets, [
    { quantity: 9, price: { method: 'fixed', unit: 'set', amountRub: 800 } },
    { quantity: 16, price: { method: 'fixed', unit: 'set', amountRub: 1500 } },
  ]);
  assert.deepEqual(catalog.storage.shelfLives.find(({ productIds }) => productIds.includes('chocolates')), {
    productIds: ['chocolates'],
    duration: 30,
    unit: 'days',
  });
});

const invalidCases = [
  ['дубли идентификаторов', data => { data.products[1].id = data.products[0].id; }, /products.*повторяющееся/],
  ['отрицательная цена', data => { data.products[0].price.amountRub = -1; }, /bento\.price\.amountRub/],
  ['неконечная цена', data => { data.products[0].price.amountRub = Infinity; }, /bento\.price\.amountRub/],
  ['неподходящая единица', data => { data.products[2].price.unit = 'piece'; }, /large-cake\.price.*kg/],
  ['неподходящий способ цены', data => { data.products[2].price.method = 'fixed'; }, /large-cake\.price.*from/],
  ['сумма для цены по чеку', data => { data.decor.bento.extras[5].price.amountRub = 0; }, /berries\.price.*сумма/],
  ['перепутанные границы веса', data => { data.products[0].weightGrams = [600, 550]; }, /bento\.weightGrams/],
  ['некорректная температура', data => { data.storage.temperatures[0].temperatureC = [6, 2]; }, /temperatureC/],
  ['нулевое количество в наборе', data => { data.products[5].sets[0].quantity = 0; }, /sets\[0\]\.quantity/],
  ['цена одной конфеты', data => {
    data.products[5].price = { method: 'fixed', unit: 'piece', amountRub: 100 };
  }, /chocolates.*отдельных наборов/],
  ['неизвестная позиция в правиле хранения', data => {
    data.storage.shelfLives[0].productIds.push('missing');
  }, /shelfLives.*missing/],
  ['отсутствующий контакт', data => { data.contacts.pop(); }, /contacts.*Telegram, MAX и WhatsApp/],
  ['ссылка на другой мессенджер', data => { data.contacts[0].url = data.contacts[2].url; }, /contacts\.telegram.*HTTPS/],
  ['ссылка на другой профиль Instagram', data => { data.instagram.label = '@other'; }, /instagram.*HTTPS/],
  ['повтор предмета комплектации', data => {
    data.packaging.bentoKit.items[1].id = data.packaging.bentoKit.items[0].id;
  }, /bentoKit\.items.*повторяющееся/],
];

for (const [name, mutate, message] of invalidCases) {
  test(`валидатор отклоняет случай «${name}»`, () => {
    const data = structuredClone(catalog);
    mutate(data);
    assert.throws(() => validateCatalog(data), message);
  });
}

test('обычная команда npm run build останавливается на невалидном каталоге', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const fixture = mkdtempSync(join(root, 'node_modules', 'catalog-build-test-'));

  try {
    for (const entry of ['package.json', 'tsconfig.json', 'astro.config.mjs', 'src']) {
      cpSync(join(root, entry), join(fixture, entry), { recursive: true });
    }
    symlinkSync(join(root, 'node_modules'), join(fixture, 'node_modules'), 'dir');

    const dataFile = join(fixture, 'src', 'data', 'catalog.ts');
    const data = readFileSync(dataFile, 'utf8');
    assert.match(data, /amountRub: 1800\b/);
    writeFileSync(dataFile, data.replace(/amountRub: 1800\b/, 'amountRub: -1'));

    const result = spawnSync('npm', ['run', 'build'], {
      cwd: fixture,
      encoding: 'utf8',
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
      timeout: 30_000,
    });
    assert.ifError(result.error);
    const output = result.stdout + result.stderr;
    assert.equal(result.status, 1, output);
    assert.match(output, /Каталог: products\.bento\.price\.amountRub/, output);
    assert.equal(existsSync(join(fixture, 'dist', 'index.html')), false);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});
