import type { Range } from './catalog.types.ts';

const numberFormat = new Intl.NumberFormat('ru', { useGrouping: true });
const listFormat = new Intl.ListFormat('ru');

export const formatRub = (amount: number) => `${numberFormat.format(amount)} ₽`;
export const formatRange = (values: Range, scale = 1) =>
  values.map(value => numberFormat.format(value / scale)).join('–');
export const listLowercase = (items: readonly string[]) =>
  listFormat.format(items.map(item => item.toLocaleLowerCase('ru')));
