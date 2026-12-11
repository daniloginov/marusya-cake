import type { ImageMetadata } from 'astro';
import type { Catalog, FillingId, GalleryCategoryId } from './catalog.types.ts';
import bento01 from '../assets/images/works/bento/bento-01.webp';
import bento02 from '../assets/images/works/bento/bento-02.webp';
import bento03 from '../assets/images/works/bento/bento-03.webp';
import bento04 from '../assets/images/works/bento/bento-04.webp';
import bento05 from '../assets/images/works/bento/bento-05.webp';
import bento06 from '../assets/images/works/bento/bento-06.webp';
import bento07 from '../assets/images/works/bento/bento-07.webp';
import bentoMaxi01 from '../assets/images/works/bento-maxi/bento-maxi-01.webp';
import bentoMaxi02 from '../assets/images/works/bento-maxi/bento-maxi-02.webp';
import bentoMaxi03 from '../assets/images/works/bento-maxi/bento-maxi-03.webp';
import bentoMaxi04 from '../assets/images/works/bento-maxi/bento-maxi-04.webp';
import bentoMaxi05 from '../assets/images/works/bento-maxi/bento-maxi-05.webp';
import bentoMaxi06 from '../assets/images/works/bento-maxi/bento-maxi-06.webp';
import bentoMaxi07 from '../assets/images/works/bento-maxi/bento-maxi-07.webp';
import largeCakes01 from '../assets/images/works/large-cakes/large-cakes-01.webp';
import largeCakes02 from '../assets/images/works/large-cakes/large-cakes-02.webp';
import largeCakes03 from '../assets/images/works/large-cakes/large-cakes-03.webp';
import largeCakes04 from '../assets/images/works/large-cakes/large-cakes-04.webp';
import largeCakes05 from '../assets/images/works/large-cakes/large-cakes-05.webp';
import desserts01 from '../assets/images/works/desserts/desserts-01.webp';
import desserts02 from '../assets/images/works/desserts/desserts-02.webp';
import desserts03 from '../assets/images/works/desserts/desserts-03.webp';
import desserts04 from '../assets/images/works/desserts/desserts-04.webp';
import desserts05 from '../assets/images/works/desserts/desserts-05.webp';
import desserts06 from '../assets/images/works/desserts/desserts-06.webp';
import snickers from '../assets/images/fillings/snickers.webp';
import chocolateBananaCaramel from '../assets/images/fillings/chocolate-banana-caramel.webp';
import vanilla from '../assets/images/fillings/vanilla.webp';
import cherryChocolate from '../assets/images/fillings/cherry-chocolate.webp';
import carrotCranberry from '../assets/images/fillings/carrot-cranberry.webp';
import carrot from '../assets/images/fillings/carrot.webp';
import classic from '../assets/images/packaging/classic.webp';
import premium from '../assets/images/packaging/premium.webp';

export interface Photo {
  src: ImageMetadata;
  alt: string;
}

const butterflyBento: Photo = { src: bento04, alt: 'Белый бенто с розовыми бабочками в коробке на сиреневом фоне' };
const berryCake: Photo = { src: largeCakes01, alt: 'Светлый торт с кольцом из клубники и голубики вокруг надписи' };
const flowerCupcakes: Photo = { src: desserts06, alt: 'Коробка капкейков с розовыми, голубыми и молочными кремовыми цветами' };
const pinkMaxi: Photo = { src: bentoMaxi02, alt: 'Розовый бенто-макси с кремовыми гирляндами, бантами и цветной посыпкой' };
const bowBento: Photo = { src: bento03, alt: 'Бенто с кремовыми цветами и белыми бантами' };
const chocolateBox: Photo = { src: desserts03, alt: 'Девять конфет с ореховым декором в квадратной коробке' };
const ruffleCake: Photo = { src: largeCakes04, alt: 'Розовый торт с кремовыми оборками, белыми бантами и свечой' };
const autumnBento: Photo = { src: bento07, alt: 'Бенто с осенними листьями, тыквами и грибами' };

// Порядок фотографий на первом экране, слева направо.
export const heroCollage: readonly Photo[] = [
  butterflyBento,
  berryCake,
  flowerCupcakes,
  pinkMaxi,
  bowBento,
  chocolateBox,
  ruffleCake,
  autumnBento,
];

export const workPhotos = {
  'bento': [
    { src: bento01, alt: 'Бенто с рисунком синего ушастого персонажа в открытой коробке' },
    { src: bento02, alt: 'Белый бенто с красной маской и чёрной паутиной' },
    bowBento,
    butterflyBento,
    { src: bento05, alt: 'Бенто с солнцем, радугой и разноцветной надписью' },
    { src: bento06, alt: 'Розовый бенто с карточным декором' },
    autumnBento,
  ],
  'bento-maxi': [
    { src: bentoMaxi01, alt: 'Голубой бенто-макси с фигурными картинками на красной салфетке' },
    pinkMaxi,
    { src: bentoMaxi03, alt: 'Белый бенто-макси с чёрной надписью и красными сердечками' },
    { src: bentoMaxi04, alt: 'Белый бенто-макси с розовой серединой и поздравлением' },
    { src: bentoMaxi05, alt: 'Розовый бенто-макси с надписью и маленькими белыми сердечками' },
    { src: bentoMaxi06, alt: 'Белый бенто-макси с разноцветными фигурками и звёздами' },
    { src: bentoMaxi07, alt: 'Кремовый бенто-макси с чёрными бантами и надписью Happy Birthday' },
  ],
  'large-cakes': [
    berryCake,
    { src: largeCakes02, alt: 'Торт с фигуркой львёнка и золотистой надписью' },
    { src: largeCakes03, alt: 'Белый торт с золотистой надписью и сердечками' },
    ruffleCake,
    { src: largeCakes05, alt: 'Торт с ягодами и надписью на красной кружевной салфетке' },
  ],
  'individual-desserts': [
    { src: desserts01, alt: 'Набор из бенто и капкейков со светлыми кремовыми розетками' },
    { src: desserts02, alt: 'Круглая коробка с десертами в шоколадной глазури' },
    chocolateBox,
    { src: desserts04, alt: 'Подарочная коробка с бордовой лентой и открыткой' },
    { src: desserts05, alt: 'Шестнадцать конфет в бумажных капсулах с ореховым декором' },
    flowerCupcakes,
  ],
} satisfies Record<GalleryCategoryId, readonly Photo[]>;

export const fillingPhotos = {
  'snickers': { src: snickers, alt: 'Слой карамели с арахисом над шоколадным коржом' },
  'chocolate-banana-caramel': { src: chocolateBananaCaramel, alt: 'Кусочки банана между шоколадными коржами' },
  'vanilla': { src: vanilla, alt: 'Светлые коржи с кремом и малиновой прослойкой' },
  'cherry-chocolate': { src: cherryChocolate, alt: 'Тёмные коржи и вишнёвая прослойка в разрезе' },
  'carrot-cranberry': { src: carrotCranberry, alt: 'Морковные коржи со светлым кремом и клюквенной прослойкой' },
  'carrot': { src: carrot, alt: 'Морковные коржи с кремом и тонкой прослойкой карамели' },
} satisfies Record<FillingId, Photo>;

export const packagingPhotos = {
  'classic': { src: classic, alt: 'Закрытая коробка с бордовым бантом и ложечкой' },
  'premium': { src: premium, alt: 'Торт в прозрачной круглой коробке с бордовой лентой' },
} satisfies Record<Exclude<keyof Catalog['packaging'], 'bentoKit'>, Photo>;
