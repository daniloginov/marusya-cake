import type { Catalog, ContactId, Price, Range } from './catalog.types.ts';

function fail(field: string, reason: string): never {
  throw new Error(`Каталог: ${field} — ${reason}`);
}

function validateUnique(values: readonly (string | number)[], field: string): void {
  const seen = new Set<string | number>();
  for (const value of values) {
    if (seen.has(value)) fail(field, `повторяющееся значение «${value}»`);
    seen.add(value);
  }
}

function validateInteger(value: number, field: string, minimum = 1): void {
  if (!Number.isSafeInteger(value) || value < minimum) {
    fail(field, `ожидается целое число не меньше ${minimum}`);
  }
}

function validateRange(range: Range, field: string, positive = true): void {
  const [min, max] = range;
  if (range.length !== 2 || !Number.isFinite(min) || !Number.isFinite(max) || min > max) {
    fail(field, 'ожидается диапазон из двух конечных чисел в порядке возрастания');
  }
  if (positive && min <= 0) fail(field, 'границы диапазона должны быть положительными');
}

function validatePrice(
  price: Price | undefined,
  field: string,
  unit: Price['unit'],
  methods: readonly Price['method'][],
): void {
  if (!price || price.unit !== unit || !methods.includes(price.method)) {
    fail(field, `допустимые способы цены: ${methods.join(', ')}; единица: ${unit ?? 'без единицы'}`);
  }
  if (price.method === 'fixed' || price.method === 'from') {
    validateInteger(price.amountRub, `${field}.amountRub`);
  } else if ('amountRub' in price) {
    fail(field, 'для цены по чеку или индивидуального расчёта сумма отсутствует');
  }
}

function validateProducts(products: Catalog['products']): void {
  if (products.length !== 6) fail('products', 'ожидаются шесть позиций');
  validateUnique(products.map(({ id }) => id), 'products');

  for (const product of products) {
    const field = `products.${product.id}`;
    switch (product.id) {
      case 'bento':
      case 'bento-maxi':
        validatePrice(product.price, `${field}.price`, 'cake', ['fixed']);
        validateRange(product.weightGrams, `${field}.weightGrams`);
        validateRange(product.diameterCm, `${field}.diameterCm`);
        validateRange(product.servings, `${field}.servings`);
        for (const serving of product.servings) validateInteger(serving, `${field}.servings`);
        break;
      case 'large-cake':
        validatePrice(product.price, `${field}.price`, 'kg', ['from']);
        validateInteger(product.minWeightGrams, `${field}.minWeightGrams`);
        validateRange(product.portionGrams, `${field}.portionGrams`);
        break;
      case 'kartoshka':
        validatePrice(product.price, `${field}.price`, 'piece', ['fixed']);
        validateInteger(product.weightGrams, `${field}.weightGrams`);
        validateInteger(product.minQuantity, `${field}.minQuantity`);
        break;
      case 'cupcakes':
        validatePrice(product.price, `${field}.price`, 'piece', ['fixed']);
        validateInteger(product.minQuantitySameFlavor, `${field}.minQuantitySameFlavor`);
        break;
      case 'chocolates':
        validateInteger(product.minQuantity, `${field}.minQuantity`);
        if (product.sets.length !== 2) fail(`${field}.sets`, 'ожидаются два набора');
        if ('price' in product) fail(field, 'цены указываются только для отдельных наборов');
        validateUnique(product.sets.map(({ quantity }) => quantity), `${field}.sets`);
        for (const [index, set] of product.sets.entries()) {
          validateInteger(set.quantity, `${field}.sets[${index}].quantity`, product.minQuantity);
          validatePrice(set.price, `${field}.sets[${index}].price`, 'set', ['fixed']);
        }
        if (!product.sets.some(({ quantity }) => quantity === product.minQuantity)) {
          fail(`${field}.minQuantity`, 'минимум должен совпадать с размером наименьшего набора');
        }
        break;
      default:
        fail(field, 'неизвестный идентификатор позиции');
    }
  }
}

const contactHosts: Record<ContactId, string> = {
  telegram: 't.me',
  max: 'max.ru',
  whatsapp: 'wa.me',
};

function validateContacts(contacts: Catalog['contacts']): void {
  validateUnique(contacts.map(({ id }) => id), 'contacts');
  if (contacts.length !== 3 || !Object.keys(contactHosts).every(id => contacts.some(contact => contact.id === id))) {
    fail('contacts', 'требуется по одному контакту Telegram, MAX и WhatsApp');
  }

  for (const { id, label, url } of contacts) {
    const parsedUrl = URL.parse(url);
    if (!label.trim() || parsedUrl?.origin !== `https://${contactHosts[id]}` ||
        parsedUrl.pathname === '/' || parsedUrl.username || parsedUrl.password) {
      fail(`contacts.${id}`, 'ожидается подпись и HTTPS-ссылка на чат указанного мессенджера');
    }
  }
}

export function validateCatalog(catalog: Catalog): void {
  validateProducts(catalog.products);
  validateContacts(catalog.contacts);
  const { label, url } = catalog.instagram;
  const profile = URL.parse(url);
  if (!/^@[a-z0-9_.]+$/i.test(label) || profile?.origin !== 'https://www.instagram.com' ||
      profile.pathname.replace(/\/$/, '') !== `/${label.slice(1)}` || profile.username || profile.password) {
    fail('instagram', 'ожидается HTTPS-ссылка на профиль с указанным именем');
  }

  const productIds = new Set<string>(catalog.products.map(({ id }) => id));
  function validateReferences(ids: readonly string[], field: string): void {
    if (ids.length === 0) fail(field, 'ожидается хотя бы одна связанная позиция');
    validateUnique(ids, field);
    for (const id of ids) {
      if (!productIds.has(id)) fail(field, `позиция «${id}» отсутствует в ассортименте`);
    }
  }

  const { bento, largeCake } = catalog.decor;
  validateReferences(bento.productIds, 'decor.bento.productIds');
  if (bento.extras.length !== 6) fail('decor.bento.extras', 'ожидаются шесть строк декора');
  validateUnique(bento.extras.map(({ id }) => id), 'decor.bento.extras');
  for (const extra of bento.extras) {
    validatePrice(extra.price, `decor.bento.extras.${extra.id}.price`, null, ['fixed', 'from', 'receipt']);
  }
  validateReferences([largeCake.productId], 'decor.largeCake.productId');
  validatePrice(largeCake.price, 'decor.largeCake.price', null, ['individual']);

  if (catalog.fillings.length !== 6) fail('fillings', 'ожидаются шесть начинок');
  validateUnique(catalog.fillings.map(({ id }) => id), 'fillings');

  const { surcharges } = catalog.packaging.premium;
  const { items } = catalog.packaging.bentoKit;
  if (items.length !== 6) fail('packaging.bentoKit.items', 'ожидаются шесть предметов');
  validateUnique(items.map(({ id }) => id), 'packaging.bentoKit.items');
  validateReferences(surcharges.map(({ productId }) => productId), 'packaging.premium.surcharges');
  for (const surcharge of surcharges) {
    validatePrice(surcharge.price, `packaging.premium.surcharges.${surcharge.productId}.price`, 'cake', ['fixed']);
  }

  if (catalog.galleryCategories.length !== 4) fail('galleryCategories', 'ожидаются четыре категории работ');
  validateUnique(catalog.galleryCategories.map(({ id }) => id), 'galleryCategories');
  for (const { id, productIds, sourcePhotoCount } of catalog.galleryCategories) {
    validateReferences(productIds, `galleryCategories.${id}.productIds`);
    validateInteger(sourcePhotoCount, `galleryCategories.${id}.sourcePhotoCount`, 0);
  }

  const { confectioner } = catalog.delivery;
  validateReferences([confectioner.productId], 'delivery.confectioner.productId');
  validateInteger(confectioner.minWeightGrams, 'delivery.confectioner.minWeightGrams');
  validatePrice(confectioner.price, 'delivery.confectioner.price', 'delivery', ['from']);
  validateInteger(catalog.orderPolicy.prepaymentPercent, 'orderPolicy.prepaymentPercent');
  if (catalog.orderPolicy.prepaymentPercent > 100) {
    fail('orderPolicy.prepaymentPercent', 'предоплата не может превышать 100%');
  }
  validateInteger(
    catalog.orderPolicy.cancellationOrRescheduleMinDaysBeforePickup,
    'orderPolicy.cancellationOrRescheduleMinDaysBeforePickup',
  );
  validateReferences(catalog.transport.productIds, 'transport.productIds');

  const { temperatures, shelfLives } = catalog.storage;
  const temperatureProductIds = temperatures.flatMap(({ productIds }) => productIds);
  validateUnique(temperatureProductIds, 'storage.temperatures.productIds');
  validateUnique(shelfLives.flatMap(({ productIds }) => productIds), 'storage.shelfLives.productIds');
  for (const [index, rule] of temperatures.entries()) {
    validateReferences(rule.productIds, `storage.temperatures[${index}].productIds`);
    validateRange(rule.temperatureC, `storage.temperatures[${index}].temperatureC`, false);
  }
  for (const { id } of catalog.products) {
    if (!temperatureProductIds.includes(id)) {
      fail('storage.temperatures.productIds', `для позиции «${id}» отсутствует температура хранения`);
    }
  }
  for (const [index, rule] of shelfLives.entries()) {
    validateReferences(rule.productIds, `storage.shelfLives[${index}].productIds`);
    validateInteger(rule.duration, `storage.shelfLives[${index}].duration`);
  }
}
