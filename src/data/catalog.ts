import type { Catalog } from './catalog.types.ts';

export const catalog: Catalog = {
  currency: 'RUB',
  products: [
    {
      id: 'bento',
      name: 'Бенто стандарт',
      shortName: 'Стандарт',
      price: { method: 'fixed', unit: 'cake', amountRub: 1800 },
      weightGrams: [550, 600],
      diameterCm: [10, 11],
      servings: [2, 3],
    },
    {
      id: 'bento-maxi',
      name: 'Бенто-макси',
      shortName: 'Макси',
      price: { method: 'fixed', unit: 'cake', amountRub: 2900 },
      weightGrams: [1200, 1300],
      diameterCm: [14, 15],
      servings: [6, 7],
    },
    {
      id: 'large-cake',
      name: 'Торты от 2 кг',
      price: { method: 'from', unit: 'kg', amountRub: 2600 },
      minWeightGrams: 2000,
      portionGrams: [170, 200],
    },
    {
      id: 'kartoshka',
      name: 'Пирожное «Картошка»',
      price: { method: 'fixed', unit: 'piece', amountRub: 250 },
      weightGrams: 80,
      minQuantity: 4,
      description: 'Нежнейшее пирожное, покрытое молочным бельгийским шоколадом.',
    },
    {
      id: 'cupcakes',
      name: 'Капкейки',
      price: { method: 'fixed', unit: 'piece', amountRub: 270 },
      minQuantitySameFlavor: 2,
      included: ['Цветная посыпка'],
      extraNote: 'Оформление ягодами, сахарной печатью оплачивается отдельно.',
    },
    {
      id: 'chocolates',
      name: 'Конфеты из бельгийского шоколада',
      minQuantity: 9,
      sets: [
        { quantity: 9, price: { method: 'fixed', unit: 'set', amountRub: 800 } },
        { quantity: 16, price: { method: 'fixed', unit: 'set', amountRub: 1500 } },
      ],
    },
  ],
  decor: {
    bento: {
      productIds: ['bento', 'bento-maxi'],
      included: ['Короткая надпись', 'Сердечки кремом'],
      extras: [
        {
          id: 'simple-design',
          name: 'Простой контурный рисунок / цветной фон / длинная надпись',
          price: { method: 'fixed', unit: null, amountRub: 100 },
        },
        {
          id: 'complex-design',
          name: 'Сложные рисунки / рисунки от 3 цветов',
          price: { method: 'fixed', unit: null, amountRub: 200 },
        },
        {
          id: 'sugar-print',
          name: 'Сахарная печать',
          price: { method: 'fixed', unit: null, amountRub: 350 },
        },
        {
          id: 'lambeth',
          name: 'Оформление кремом в стиле Ламбет',
          price: { method: 'fixed', unit: null, amountRub: 300 },
        },
        {
          id: 'chocolate-figures',
          name: 'Шоколадные фигурки',
          price: { method: 'from', unit: null, amountRub: 250 },
        },
        {
          id: 'berries',
          name: 'Ягоды',
          price: { method: 'receipt', unit: null },
          note: 'По чеку на момент покупки',
        },
      ],
    },
    largeCake: {
      productId: 'large-cake',
      items: ['Ягоды', 'Сахарная печать', 'Пряники', 'Фигурки', 'Леденцы'],
      price: { method: 'individual', unit: null },
    },
  },
  fillings: [
    {
      id: 'snickers',
      name: 'Сникерс',
      description: 'Шоколадные коржи, кремчиз, сливочная карамель и солёный арахис.',
    },
    {
      id: 'chocolate-banana-caramel',
      name: 'Шоколад-банан-карамель',
      description: 'Шоколадные коржи, кремчиз, бананы в карамели.',
    },
    {
      id: 'vanilla',
      name: 'Ванильный',
      description: 'Ванильные коржи, кремчиз, конфи из малины.',
    },
    {
      id: 'cherry-chocolate',
      name: 'Вишня-шоколад',
      description: 'Шоколадные коржи, кремчиз, конфи из вишни.',
    },
    {
      id: 'carrot-cranberry',
      name: 'Морковный с клюквой',
      description: 'Пряные морковные коржи, конфи из клюквы, кремчиз.',
    },
    {
      id: 'carrot',
      name: 'Морковный',
      description: 'Пряные морковные коржи, кремчиз, сливочная карамель.',
      note: 'Морковка не чувствуется.',
    },
  ],
  packaging: {
    classic: { name: 'Классическая коробка', included: true },
    premium: {
      name: 'Премиум прозрачная коробка',
      surcharges: [
        { productId: 'bento', price: { method: 'fixed', unit: 'cake', amountRub: 250 } },
        { productId: 'bento-maxi', price: { method: 'fixed', unit: 'cake', amountRub: 300 } },
      ],
    },
    bentoKit: {
      items: [
        { id: 'candle', name: 'Свечка' },
        { id: 'card', name: 'Открытка' },
        { id: 'confetti', name: 'Конфетти' },
        { id: 'bag', name: 'Пакет' },
        { id: 'gift-box', name: 'Упаковка с бантом' },
        { id: 'spoon', name: 'Ложечка' },
      ],
    },
  },
  galleryCategories: [
    { id: 'bento', name: 'Бенто-торты', productIds: ['bento'], sourcePhotoCount: 7 },
    { id: 'bento-maxi', name: 'Бенто-макси', productIds: ['bento-maxi'], sourcePhotoCount: 7 },
    { id: 'large-cakes', name: 'Торты от 2 кг', productIds: ['large-cake'], sourcePhotoCount: 5 },
    {
      id: 'individual-desserts',
      name: 'Штучные десерты',
      productIds: ['kartoshka', 'cupcakes', 'chocolates'],
      sourcePhotoCount: 6,
    },
  ],
  contacts: [
    { id: 'telegram', label: 'Написать в Telegram', url: 'https://t.me/margosharf' },
    {
      id: 'max',
      label: 'Написать в MAX',
      url: 'https://max.ru/u/f9LHodD0cOKNRYqxvZU8iwl8J29x-oT3w-0IiXum37jA45aKtvSjyV1MN70',
    },
    {
      id: 'whatsapp',
      label: 'Написать в WhatsApp',
      url: 'https://wa.me/79191478398?s=p',
    },
  ],
  instagram: {
    label: '@marusya.cakess',
    url: 'https://www.instagram.com/marusya.cakess?hvrq=cHV0Z2ZmM3lqdzI=',
  },
  delivery: {
    pickup: 'Уфа, ул. Энтузиастов, 7 (район ТРЦ «Планета»)',
    shortPickup: 'Уфа, Энтузиастов, 7',
    courier: 'Доставка курьером оформляется клиентом самостоятельно.',
    confectioner: {
      productId: 'large-cake',
      minWeightGrams: 3000,
      price: { method: 'from', unit: 'delivery', amountRub: 300 },
    },
  },
  orderPolicy: {
    prepaymentPercent: 50,
    cancellationOrRescheduleMinDaysBeforePickup: 3,
    allergyNotice: 'Если у вас имеется пищевая аллергия, пожалуйста, предупредите об этом при оформлении заказа.',
  },
  transport: {
    productIds: ['bento', 'bento-maxi', 'large-cake'],
    rules: [
      'Везите торт только на ровной поверхности (поставьте на пол), не на коленях и не на руках.',
      'Летом направляйте на торт кондиционер, зимой берегите от нагрева печкой.',
      'После перевозки уберите торт в холодильник.',
    ],
  },
  storage: {
    temperatures: [
      { productIds: ['bento', 'bento-maxi', 'large-cake', 'cupcakes', 'kartoshka'], temperatureC: [2, 6] },
      { productIds: ['chocolates'], temperatureC: [15, 20], dryPlace: true },
    ],
    shelfLives: [
      { productIds: ['bento', 'bento-maxi', 'large-cake'], duration: 48, unit: 'hours', startsAt: 'pickup' },
      { productIds: ['chocolates'], duration: 30, unit: 'days' },
    ],
  },
  about: {
    text: 'Я Маргарита, кондитер со стажем работы более 5 лет. Создаю десерты, в которые влюбляются! Работаю исключительно с натуральными и качественными ингредиентами.',
    portraitStatus: 'pending',
  },
  branding: {
    siteName: 'Marusya Cake',
    name: 'Marusya',
    subtitle: 'CAKE',
    tagline: 'Для самых сладких моментов',
    logoFont: 'Bickham Script Pro',
    brandColor: '#470410',
    milkColor: '#FFF9F2',
    logoStatus: 'provided',
  },
};
