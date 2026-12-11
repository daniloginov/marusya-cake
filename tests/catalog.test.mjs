import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { catalog } from '../src/data/catalog.ts';
import { validateCatalog } from '../src/data/validate-catalog.ts';

function findBy(records, key, value) {
  const record = records.find(item => item[key] === value);
  assert.ok(record, `Ожидалась запись ${key}=${value}`);
  return record;
}

const byId = (records, id) => findBy(records, 'id', id);
const indexBy = (records, key) => Object.fromEntries(records.map(item => [item[key], item]));

test('рабочий каталог проходит валидацию', () => {
  assert.doesNotThrow(() => validateCatalog(catalog));
});

test('три контакта заказа и отдельный Instagram совпадают с согласованными ссылками', () => {
  assert.deepEqual(indexBy(catalog.contacts, 'id'), {
    telegram: { id: 'telegram', label: 'Написать в Telegram', url: 'https://t.me/margosharf' },
    max: { id: 'max', label: 'Написать в MAX', url: 'https://max.ru/u/f9LHodD0cOKNRYqxvZU8iwl8J29x-oT3w-0IiXum37jA45aKtvSjyV1MN70' },
    whatsapp: { id: 'whatsapp', label: 'Написать в WhatsApp', url: 'https://wa.me/79191478398?s=p' },
  });
  assert.deepEqual(catalog.instagram, {
    label: '@marusya.cakess',
    url: 'https://www.instagram.com/marusya.cakess?hvrq=cHV0Z2ZmM3lqdzI=',
  });
});

test('шесть начинок и текст о Маргарите совпадают с согласованными формулировками', () => {
  assert.deepEqual(indexBy(catalog.fillings, 'id'), {
    snickers: { id: 'snickers', name: 'Сникерс', description: 'Шоколадные коржи, кремчиз, сливочная карамель и солёный арахис.' },
    'chocolate-banana-caramel': {
      id: 'chocolate-banana-caramel',
      name: 'Шоколад-банан-карамель',
      description: 'Шоколадные коржи, кремчиз, бананы в карамели.',
    },
    vanilla: { id: 'vanilla', name: 'Ванильный', description: 'Ванильные коржи, кремчиз, конфи из малины.' },
    'cherry-chocolate': { id: 'cherry-chocolate', name: 'Вишня-шоколад', description: 'Шоколадные коржи, кремчиз, конфи из вишни.' },
    'carrot-cranberry': {
      id: 'carrot-cranberry',
      name: 'Морковный с клюквой',
      description: 'Пряные морковные коржи, конфи из клюквы, кремчиз.',
    },
    carrot: {
      id: 'carrot',
      name: 'Морковный',
      description: 'Пряные морковные коржи, кремчиз, сливочная карамель.',
      note: 'Морковка не чувствуется.',
    },
  });
  assert.equal(catalog.about.text,
    'Я Маргарита, кондитер со стажем работы более 5 лет. Создаю десерты, в которые влюбляются! Работаю исключительно с натуральными и качественными ингредиентами.');
});

test('прайс и минимумы сохраняют согласованные значения', () => {
  assert.equal(catalog.currency, 'RUB');
  assert.deepEqual(indexBy(catalog.products, 'id'), {
    bento: {
      id: 'bento', name: 'Бенто стандарт', shortName: 'Стандарт',
      price: { method: 'fixed', unit: 'cake', amountRub: 1800 },
      weightGrams: [550, 600], diameterCm: [10, 11], servings: [2, 3],
    },
    'bento-maxi': {
      id: 'bento-maxi', name: 'Бенто-макси', shortName: 'Макси',
      price: { method: 'fixed', unit: 'cake', amountRub: 2900 },
      weightGrams: [1200, 1300], diameterCm: [14, 15], servings: [6, 7],
    },
    'large-cake': {
      id: 'large-cake', name: 'Торты от 2 кг',
      price: { method: 'from', unit: 'kg', amountRub: 2600 },
      minWeightGrams: 2000, portionGrams: [170, 200],
    },
    kartoshka: {
      id: 'kartoshka', name: 'Пирожное «Картошка»',
      price: { method: 'fixed', unit: 'piece', amountRub: 250 },
      weightGrams: 80, minQuantity: 4,
      description: 'Нежнейшее пирожное, покрытое молочным бельгийским шоколадом.',
    },
    cupcakes: {
      id: 'cupcakes', name: 'Капкейки',
      price: { method: 'fixed', unit: 'piece', amountRub: 270 },
      minQuantitySameFlavor: 2, included: ['Цветная посыпка'],
      extraNote: 'Оформление ягодами, сахарной печатью оплачивается отдельно.',
    },
    chocolates: {
      id: 'chocolates', name: 'Конфеты из бельгийского шоколада', minQuantity: 9,
      sets: [
        { quantity: 9, price: { method: 'fixed', unit: 'set', amountRub: 800 } },
        { quantity: 16, price: { method: 'fixed', unit: 'set', amountRub: 1500 } },
      ],
    },
  });
});

test('у декора согласованные суммы и способы цены', () => {
  const { bento, largeCake } = catalog.decor;
  assert.deepEqual(new Set(bento.productIds), new Set(['bento', 'bento-maxi']));
  assert.deepEqual(bento.included, ['Короткая надпись', 'Сердечки кремом']);
  assert.deepEqual(indexBy(bento.extras, 'id'), {
    'simple-design': {
      id: 'simple-design', name: 'Простой контурный рисунок / цветной фон / длинная надпись',
      price: { method: 'fixed', unit: null, amountRub: 100 },
    },
    'complex-design': {
      id: 'complex-design', name: 'Сложные рисунки / рисунки от 3 цветов',
      price: { method: 'fixed', unit: null, amountRub: 200 },
    },
    'sugar-print': {
      id: 'sugar-print', name: 'Сахарная печать', price: { method: 'fixed', unit: null, amountRub: 350 },
    },
    lambeth: {
      id: 'lambeth', name: 'Оформление кремом в стиле Ламбет',
      price: { method: 'fixed', unit: null, amountRub: 300 },
    },
    'chocolate-figures': {
      id: 'chocolate-figures', name: 'Шоколадные фигурки', price: { method: 'from', unit: null, amountRub: 250 },
    },
    berries: {
      id: 'berries', name: 'Ягоды', price: { method: 'receipt', unit: null }, note: 'По чеку на момент покупки',
    },
  });
  assert.deepEqual(largeCake, {
    productId: 'large-cake',
    items: ['Ягоды', 'Сахарная печать', 'Пряники', 'Фигурки', 'Леденцы'],
    price: { method: 'individual', unit: null },
  });
});

test('упаковка и галереи сохраняют состав и привязку к ассортименту', () => {
  const { classic, premium, bentoKit } = catalog.packaging;
  assert.deepEqual(classic, { name: 'Классическая коробка', included: true });
  assert.equal(premium.name, 'Премиум прозрачная коробка');
  assert.deepEqual(indexBy(premium.surcharges, 'productId'), {
    bento: { productId: 'bento', price: { method: 'fixed', unit: 'cake', amountRub: 250 } },
    'bento-maxi': { productId: 'bento-maxi', price: { method: 'fixed', unit: 'cake', amountRub: 300 } },
  });
  assert.deepEqual(bentoKit.items.map(({ name }) => name), [
    'Свечка', 'Открытка', 'Конфетти', 'Пакет', 'Упаковка с бантом', 'Ложечка',
  ]);
  assert.deepEqual(indexBy(catalog.galleryCategories, 'id'), {
    bento: { id: 'bento', name: 'Бенто-торты', productIds: ['bento'], sourcePhotoCount: 7 },
    'bento-maxi': { id: 'bento-maxi', name: 'Бенто-макси', productIds: ['bento-maxi'], sourcePhotoCount: 7 },
    'large-cakes': { id: 'large-cakes', name: 'Торты от 2 кг', productIds: ['large-cake'], sourcePhotoCount: 5 },
    'individual-desserts': {
      id: 'individual-desserts', name: 'Штучные десерты',
      productIds: ['kartoshka', 'cupcakes', 'chocolates'], sourcePhotoCount: 6,
    },
  });
});

test('получение заказа, перевозка и брендинг совпадают с согласованными значениями', () => {
  assert.deepEqual(catalog.delivery, {
    pickup: 'Уфа, ул. Энтузиастов, 7 (район ТРЦ «Планета»)',
    shortPickup: 'Уфа, Энтузиастов, 7',
    courier: 'Доставка курьером оформляется клиентом самостоятельно.',
    confectioner: {
      productId: 'large-cake', minWeightGrams: 3000,
      price: { method: 'from', unit: 'delivery', amountRub: 300 },
    },
  });
  assert.deepEqual(catalog.orderPolicy, {
    prepaymentPercent: 50,
    cancellationOrRescheduleMinDaysBeforePickup: 3,
    allergyNotice: 'Если у вас имеется пищевая аллергия, пожалуйста, предупредите об этом при оформлении заказа.',
  });
  assert.deepEqual(new Set(catalog.transport.productIds), new Set(['bento', 'bento-maxi', 'large-cake']));
  assert.deepEqual(catalog.transport.rules, [
    'Везите торт только на ровной поверхности (поставьте на пол), не на коленях и не на руках.',
    'Летом направляйте на торт кондиционер, зимой берегите от нагрева печкой.',
    'После перевозки уберите торт в холодильник.',
  ]);
  assert.deepEqual(catalog.branding, {
    siteName: 'Marusya Cake', name: 'Marusya', subtitle: 'CAKE', tagline: 'Для самых сладких моментов',
    logoFont: 'Bickham Script Pro', brandColor: '#470410', milkColor: '#FFF9F2', logoStatus: 'provided',
  });
});

test('у всех позиций есть температура, сроки годности указаны в согласованном объёме', () => {
  const byProduct = rules => Object.fromEntries(rules.flatMap(({ productIds, ...rule }) =>
    productIds.map(id => [id, rule])));
  const refrigerated = { temperatureC: [2, 6] };
  const cakes = { duration: 48, unit: 'hours', startsAt: 'pickup' };
  const temperatures = byProduct(catalog.storage.temperatures);
  assert.deepEqual(new Set(Object.keys(temperatures)), new Set(catalog.products.map(({ id }) => id)));
  assert.deepEqual(temperatures, {
    bento: refrigerated, 'bento-maxi': refrigerated, 'large-cake': refrigerated,
    cupcakes: refrigerated, kartoshka: refrigerated, chocolates: { temperatureC: [15, 20], dryPlace: true },
  });
  assert.deepEqual(byProduct(catalog.storage.shelfLives), {
    bento: cakes, 'bento-maxi': cakes, 'large-cake': cakes, chocolates: { duration: 30, unit: 'days' },
  });
});

const invalidCases = [
  ['дубли идентификаторов', data => { byId(data.products, 'bento-maxi').id = 'bento'; }, /products.*повторяющееся/],
  ['отрицательная цена', data => { byId(data.products, 'bento').price.amountRub = -1; }, /bento\.price\.amountRub/],
  ['неконечная цена', data => { byId(data.products, 'bento').price.amountRub = Infinity; }, /bento\.price\.amountRub/],
  ['неподходящая единица', data => { byId(data.products, 'large-cake').price.unit = 'piece'; }, /large-cake\.price.*kg/],
  ['неподходящий способ цены', data => { byId(data.products, 'large-cake').price.method = 'fixed'; }, /large-cake\.price.*from/],
  ['сумма для цены по чеку', data => { byId(data.decor.bento.extras, 'berries').price.amountRub = 0; }, /berries\.price.*сумма/],
  ['перепутанные границы веса', data => { byId(data.products, 'bento').weightGrams = [600, 550]; }, /bento\.weightGrams/],
  ['некорректная температура', data => {
    const rule = data.storage.temperatures.find(({ productIds }) => productIds.includes('bento'));
    rule.temperatureC = [6, 2];
  }, /temperatureC/],
  ['позиция без температуры хранения', data => {
    const rule = data.storage.temperatures.find(({ productIds }) => productIds.includes('cupcakes'));
    rule.productIds = rule.productIds.filter(id => id !== 'cupcakes');
  }, /storage\.temperatures\.productIds.*cupcakes/],
  ['повтор температуры хранения', data => {
    const rule = data.storage.temperatures.find(({ productIds }) => productIds.includes('chocolates'));
    rule.productIds.push('cupcakes');
  }, /storage\.temperatures\.productIds.*повторяющееся.*cupcakes/],
  ['нулевое количество в наборе', data => {
    const { sets, minQuantity } = byId(data.products, 'chocolates');
    findBy(sets, 'quantity', minQuantity).quantity = 0;
  }, /sets\[\d+\]\.quantity/],
  ['цена одной конфеты', data => {
    byId(data.products, 'chocolates').price = { method: 'fixed', unit: 'piece', amountRub: 100 };
  }, /chocolates.*отдельных наборов/],
  ['неизвестная позиция в правиле хранения', data => {
    const rule = data.storage.shelfLives.find(({ productIds }) => productIds.includes('bento'));
    rule.productIds.push('missing');
  }, /shelfLives.*missing/],
  ['отсутствующий контакт', data => {
    data.contacts = data.contacts.filter(({ id }) => id !== 'whatsapp');
  }, /contacts.*Telegram, MAX и WhatsApp/],
  ['ссылка на другой мессенджер', data => {
    byId(data.contacts, 'telegram').url = byId(data.contacts, 'whatsapp').url;
  }, /contacts\.telegram.*HTTPS/],
  ['ссылка на другой профиль Instagram', data => { data.instagram.label = '@other'; }, /instagram.*HTTPS/],
  ['повтор предмета комплектации', data => {
    byId(data.packaging.bentoKit.items, 'card').id = 'candle';
  }, /bentoKit\.items.*повторяющееся/],
];

for (const [name, mutate, message] of invalidCases) {
  test(`валидатор отклоняет случай «${name}»`, () => {
    const data = structuredClone(catalog);
    mutate(data);
    assert.throws(() => validateCatalog(data), message);
  });
}

test('обычная команда npm run build останавливается на невалидном каталоге', t => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const fixture = mkdtempSync(join(tmpdir(), 'marusya-catalog-build-'));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));

  for (const entry of ['package.json', 'tsconfig.json', 'astro.config.mjs', 'public', 'src']) {
    cpSync(join(root, entry), join(fixture, entry), { recursive: true });
  }
  symlinkSync(join(root, 'node_modules'), join(fixture, 'node_modules'), 'dir');

  const data = structuredClone(catalog);
  byId(data.products, 'bento').price.amountRub = -1;
  writeFileSync(join(fixture, 'src', 'data', 'catalog.ts'), `export const catalog = ${JSON.stringify(data)};\n`);

  const result = spawnSync('npm', ['run', 'build'], {
    cwd: fixture,
    encoding: 'utf8',
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
    timeout: 60_000,
  });
  assert.ifError(result.error);
  const output = result.stdout + result.stderr;
  assert.equal(result.status, 1, output);
  assert.match(output, /Каталог: products\.bento\.price\.amountRub/, output);
  assert.equal(existsSync(join(fixture, 'dist', 'index.html')), false);
});
