export type Range = readonly [min: number, max: number];

export type PriceUnit = 'cake' | 'piece' | 'kg' | 'set' | 'delivery';
type AmountMethod = 'fixed' | 'from';

export type AmountPrice<
  Unit extends PriceUnit | null = PriceUnit | null,
  Method extends AmountMethod = AmountMethod,
> = {
  method: Method;
  unit: Unit;
  amountRub: number;
};

type Unpriced<Method extends 'receipt' | 'individual'> = {
  method: Method;
  unit: null;
  amountRub?: never;
};

export type Price = AmountPrice | Unpriced<'receipt' | 'individual'>;

type Identified = { id: string; name: string };
export type ProductId = 'bento' | 'bento-maxi' | 'large-cake' | 'kartoshka' | 'cupcakes' | 'chocolates';

type Product = { name: string; description?: string } & (
  | {
      id: 'bento' | 'bento-maxi';
      shortName: string;
      price: AmountPrice<'cake', 'fixed'>;
      weightGrams: Range;
      diameterCm: Range;
      servings: Range;
    }
  | {
      id: 'large-cake';
      price: AmountPrice<'kg', 'from'>;
      minWeightGrams: number;
      portionGrams: Range;
    }
  | {
      id: 'kartoshka';
      price: AmountPrice<'piece', 'fixed'>;
      weightGrams: number;
      minQuantity: number;
    }
  | {
      id: 'cupcakes';
      price: AmountPrice<'piece', 'fixed'>;
      minQuantitySameFlavor: number;
      included: readonly string[];
      extraNote: string;
    }
  | {
      id: 'chocolates';
      minQuantity: number;
      sets: readonly {
        quantity: number;
        price: AmountPrice<'set', 'fixed'>;
      }[];
    }
);

type BentoId = Extract<ProductId, 'bento' | 'bento-maxi'>;
type ProductScope = readonly [ProductId, ...ProductId[]];
export type ContactId = 'telegram' | 'max' | 'whatsapp';
export type BentoKitItemId = 'candle' | 'card' | 'confetti' | 'bag' | 'gift-box' | 'spoon';
export type GalleryCategoryId = 'bento' | 'bento-maxi' | 'large-cakes' | 'individual-desserts';
export type FillingId = 'snickers' | 'chocolate-banana-caramel' | 'vanilla' | 'cherry-chocolate' | 'carrot-cranberry' | 'carrot';

export interface Catalog {
  currency: 'RUB';
  products: readonly Product[];
  decor: {
    bento: {
      productIds: readonly BentoId[];
      included: readonly string[];
      extras: readonly (Identified & {
        price: AmountPrice<null> | Unpriced<'receipt'>;
        note?: string;
      })[];
    };
    largeCake: {
      productId: 'large-cake';
      items: readonly string[];
      price: Unpriced<'individual'>;
    };
  };
  fillings: readonly { id: FillingId; name: string; description: string; note?: string }[];
  packaging: {
    classic: { name: string; included: true };
    premium: {
      name: string;
      surcharges: readonly { productId: BentoId; price: AmountPrice<'cake', 'fixed'> }[];
    };
    bentoKit: { items: readonly { id: BentoKitItemId; name: string }[] };
  };
  galleryCategories: readonly {
    id: GalleryCategoryId;
    name: string;
    productIds: ProductScope;
    sourcePhotoCount: number;
  }[];
  contacts: readonly { id: ContactId; label: string; url: string }[];
  instagram: { label: string; url: string };
  delivery: {
    pickup: string;
    shortPickup: string;
    courier: string;
    confectioner: {
      productId: 'large-cake';
      minWeightGrams: number;
      price: AmountPrice<'delivery', 'from'>;
    };
  };
  orderPolicy: {
    prepaymentPercent: number;
    cancellationOrRescheduleMinDaysBeforePickup: number;
    allergyNotice: string;
  };
  transport: { productIds: ProductScope; rules: readonly string[] };
  storage: {
    temperatures: readonly {
      productIds: ProductScope;
      temperatureC: Range;
      dryPlace?: true;
    }[];
    shelfLives: readonly ({
      productIds: ProductScope;
      duration: number;
    } & (
      | { unit: 'hours'; startsAt: 'pickup' }
      | { unit: 'days'; startsAt?: never }
    ))[];
  };
  about: { text: string; portraitStatus: 'pending' };
  branding: {
    siteName: string;
    name: string;
    subtitle: string;
    tagline: string;
    logoFont: string;
    brandColor: string;
    milkColor: string;
    logoStatus: 'provided';
  };
}
