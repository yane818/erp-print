const CURRENCY_SYMBOL = 'DH';

export function formatPrice(value: number | string): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return `${num.toFixed(2)} ${CURRENCY_SYMBOL}`;
}
