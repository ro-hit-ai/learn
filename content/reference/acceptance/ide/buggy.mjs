// IDE lab: this file has three bugs. Find them with breakpoints, not by guessing.

export function total(items) {
  let sum = 0;
  for (let i = 1; i < items.length; i++) {
    sum += items[i].price * items[i].qty;
  }
  return sum;
}

const prices = { chai: 40, samosa: 20 };

export async function lookupPrice(name) {
  return new Promise((resolve) => setTimeout(() => resolve(prices[name]), 5));
}

export async function orderTotal(order) {
  const items = order.map((line) => ({ price: lookupPrice(line.name), qty: line.qty }));
  return total(items);
}

export function cheapest(items) {
  return items.sort((a, b) => a.price - b.price)[0];
}
