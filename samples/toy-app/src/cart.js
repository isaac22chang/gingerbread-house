export function total(items) {
  return items.reduce((sum, { price, qty = 1 }) => sum + price * qty, 0);
}
