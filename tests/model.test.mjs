import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyState, addProduct, updateProduct, archiveProduct, stockIn, adjustStock, sell,
  lowStockProducts, searchProducts, dashboard, dayRange, exportJSON, importJSON, productsCSV,
} from '../assets/model.js';
import { parseAmount, formatAmount } from '../assets/money.js';

const T0 = new Date('2026-12-11T10:00:00+02:00').getTime();

function seeded() {
  let state = emptyState();
  let r = addProduct(state, { name: 'شاحن سامسونج 25 وات', category: 'accessories', model: 'EP-TA800', cost: '120', price: '220', qty: 10, lowStock: 3 }, { now: T0, id: 'p1' });
  state = r.state;
  r = addProduct(state, { name: 'سكرين A12', category: 'parts', cost: '150.50', price: '300', qty: 2, lowStock: 2 }, { now: T0 + 1, id: 'p2' });
  state = r.state;
  r = addProduct(state, { name: 'Redmi Note 13', category: 'phones', model: '23124RA7EO', code: '356789012345678', cost: '5200', price: '6100', qty: 4, lowStock: 1 }, { now: T0 + 2, id: 'p3' });
  return r.state;
}

test('addProduct stores money as piastres and logs a movement', () => {
  const state = seeded();
  const charger = state.products.find((p) => p.id === 'p1');
  assert.equal(charger.cost, 12000);
  assert.equal(charger.price, 22000);
  assert.equal(charger.qty, 10);
  assert.equal(state.movements.length, 3);
  assert.equal(state.movements[2].type, 'create');
  assert.equal(state.movements[2].qtyAfter, 10);
});

test('addProduct rejects a product without a name or with negative numbers', () => {
  const state = emptyState();
  assert.throws(() => addProduct(state, { name: '  ' }), /اسم الصنف مطلوب/);
  assert.throws(() => addProduct(state, { name: 'x', price: '-1' }), /بالسالب/);
  assert.throws(() => addProduct(state, { name: 'x', qty: 1.5 }), /رقم صحيح/);
  assert.throws(() => addProduct(state, { name: 'x', price: 'abc' }), /غير صالح/);
});

test('selling decrements stock and keeps an exact total', () => {
  let state = seeded();
  const result = sell(state, { productId: 'p3', qty: 2, unitPrice: '6000' }, { now: T0 + 100, id: 's1' });
  state = result.state;
  const phone = state.products.find((p) => p.id === 'p3');
  assert.equal(phone.qty, 2);
  assert.equal(result.sale.total, 1200000);
  assert.equal(state.sales.length, 1);
  assert.equal(state.movements[0].type, 'sale');
  assert.equal(state.movements[0].delta, -2);
  assert.equal(state.movements[0].qtyAfter, 2);
});

test('selling defaults to the product price', () => {
  const state = seeded();
  const result = sell(state, { productId: 'p1', qty: 1 }, { now: T0 + 5, id: 's2' });
  assert.equal(result.sale.unitPrice, 22000);
  assert.equal(result.sale.total, 22000);
});

test('selling more than stock is refused and changes nothing', () => {
  const state = seeded();
  assert.throws(() => sell(state, { productId: 'p2', qty: 3 }, { now: T0 }), /الكمية المتاحة 2 بس/);
  assert.equal(state.products.find((p) => p.id === 'p2').qty, 2);
  assert.equal(state.sales.length, 0);
});

test('selling exactly the remaining stock is allowed, then the next one is not', () => {
  let state = seeded();
  state = sell(state, { productId: 'p2', qty: 2 }, { now: T0 }).state;
  assert.equal(state.products.find((p) => p.id === 'p2').qty, 0);
  assert.throws(() => sell(state, { productId: 'p2', qty: 1 }, { now: T0 }), /الكمية المتاحة 0 بس/);
});

test('selling zero or a negative quantity is refused', () => {
  const state = seeded();
  assert.throws(() => sell(state, { productId: 'p1', qty: 0 }), /أكبر من صفر/);
  assert.throws(() => sell(state, { productId: 'p1', qty: -3 }), /أكبر من صفر/);
});

test('an archived product cannot be sold', () => {
  let state = seeded();
  state = archiveProduct(state, 'p1', { now: T0 }).state;
  assert.throws(() => sell(state, { productId: 'p1', qty: 1 }), /الصنف مؤرشف/);
  assert.equal(state.products.find((p) => p.id === 'p1').qty, 10);
});

test('a sale at a discount keeps the exact arithmetic', () => {
  let state = seeded();
  const result = sell(state, { productId: 'p3', qty: 3, unitPrice: '5999.99' }, { now: T0 });
  state = result.state;
  assert.equal(result.sale.total, parseAmount('17999.97'));
  assert.equal(formatAmount(result.sale.total), '17,999.97');
});

test('stock in raises the quantity and records the note and date', () => {
  let state = seeded();
  const result = stockIn(state, { productId: 'p2', qty: 5, unitCost: '155', note: 'فاتورة مورد 44' }, { now: T0 + 500, id: 'm-in' });
  state = result.state;
  const part = state.products.find((p) => p.id === 'p2');
  assert.equal(part.qty, 7);
  assert.equal(part.cost, 15500);
  const movement = state.movements[0];
  assert.equal(movement.id, 'm-in');
  assert.equal(movement.type, 'in');
  assert.equal(movement.delta, 5);
  assert.equal(movement.qtyAfter, 7);
  assert.equal(movement.note, 'فاتورة مورد 44');
  assert.equal(movement.at, T0 + 500);
  assert.equal(movement.total, 77500);
});

test('stock in refuses zero, negative and archived products', () => {
  let state = seeded();
  assert.throws(() => stockIn(state, { productId: 'p1', qty: 0 }), /أكبر من صفر/);
  assert.throws(() => stockIn(state, { productId: 'p1', qty: -2 }), /أكبر من صفر/);
  state = archiveProduct(state, 'p1', { now: T0 }).state;
  assert.throws(() => stockIn(state, { productId: 'p1', qty: 1 }), /الصنف مؤرشف/);
});

test('adjustStock sets the counted quantity and logs the difference', () => {
  let state = seeded();
  const result = adjustStock(state, { productId: 'p1', qty: 7, note: 'جرد آخر اليوم' }, { now: T0 + 900 });
  state = result.state;
  assert.equal(state.products.find((p) => p.id === 'p1').qty, 7);
  assert.equal(state.movements[0].delta, -3);
  assert.equal(state.movements[0].type, 'adjust');
  assert.equal(state.movements[0].note, 'جرد آخر اليوم');
});

test('editing a quantity goes through the ledger, editing a price does not touch stock', () => {
  let state = seeded();
  state = updateProduct(state, 'p1', { qty: 4 }, { now: T0 + 1000 }).state;
  assert.equal(state.products.find((p) => p.id === 'p1').qty, 4);
  assert.equal(state.movements[0].type, 'adjust');
  state = updateProduct(state, 'p1', { price: '250' }, { now: T0 + 1100 }).state;
  assert.equal(state.products.find((p) => p.id === 'p1').price, 25000);
  assert.equal(state.products.find((p) => p.id === 'p1').qty, 4);
  assert.equal(state.movements[0].type, 'edit');
});

test('low stock list respects the threshold, skips archived products and sorts by quantity', () => {
  let state = seeded();
  let low = lowStockProducts(state);
  assert.deepEqual(low.map((p) => p.id), ['p2']);
  state = sell(state, { productId: 'p1', qty: 8 }, { now: T0 }).state;
  low = lowStockProducts(state);
  assert.deepEqual(low.map((p) => p.id), ['p2', 'p1']);
  state = archiveProduct(state, 'p2', { now: T0 }).state;
  assert.deepEqual(lowStockProducts(state).map((p) => p.id), ['p1']);
});

test('a product exactly at its threshold counts as low stock', () => {
  const state = seeded();
  const part = state.products.find((p) => p.id === 'p2');
  assert.equal(part.qty, part.lowStock);
  assert.ok(lowStockProducts(state).some((p) => p.id === 'p2'));
});

test('dashboard totals for today, stock value and profit', () => {
  let state = seeded();
  state = sell(state, { productId: 'p1', qty: 2 }, { now: T0 + 60 }).state;
  state = sell(state, { productId: 'p3', qty: 1, unitPrice: '6000' }, { now: T0 + 120 }).state;
  state = sell(state, { productId: 'p1', qty: 1 }, { now: T0 - 3 * 24 * 3600 * 1000 }).state;

  const range = dayRange(new Date(T0 + 3600 * 1000));
  const today = dashboard(state, range);
  assert.equal(today.salesCount, 2);
  assert.equal(today.unitsSold, 3);
  assert.equal(today.salesTotal, 44000 + 600000);
  assert.equal(today.profit, (22000 - 12000) * 2 + (600000 - 520000));

  const all = dashboard(state);
  assert.equal(all.salesCount, 3);
  assert.equal(all.productCount, 3);

  const cost = state.products.reduce((n, p) => n + p.cost * p.qty, 0);
  const sale = state.products.reduce((n, p) => n + p.price * p.qty, 0);
  assert.equal(all.stockCost, cost);
  assert.equal(all.stockSale, sale);
  assert.equal(all.lowStockCount, 1);
});

test('dashboard ignores archived products in stock value', () => {
  let state = seeded();
  const before = dashboard(state).stockCost;
  state = archiveProduct(state, 'p3', { now: T0 }).state;
  const after = dashboard(state).stockCost;
  assert.equal(after, before - 5200 * 100 * 4);
});

test('search matches name, model and code, and filters by category', () => {
  const state = seeded();
  assert.deepEqual(searchProducts(state, { query: 'شاحن' }).map((p) => p.id), ['p1']);
  assert.deepEqual(searchProducts(state, { query: '23124' }).map((p) => p.id), ['p3']);
  assert.deepEqual(searchProducts(state, { query: '356789' }).map((p) => p.id), ['p3']);
  assert.deepEqual(searchProducts(state, { category: 'parts' }).map((p) => p.id), ['p2']);
  assert.equal(searchProducts(state, { query: 'zzz' }).length, 0);
});

test('sorting by quantity and by stock value', () => {
  const state = seeded();
  assert.deepEqual(searchProducts(state, { sort: 'qty-asc' }).map((p) => p.id), ['p2', 'p3', 'p1']);
  assert.deepEqual(searchProducts(state, { sort: 'qty-desc' }).map((p) => p.id), ['p1', 'p3', 'p2']);
  assert.deepEqual(searchProducts(state, { sort: 'value-desc' }).map((p) => p.id), ['p3', 'p1', 'p2']);
});

test('archived products are hidden unless asked for', () => {
  let state = seeded();
  state = archiveProduct(state, 'p1', { now: T0 }).state;
  assert.equal(searchProducts(state, {}).length, 2);
  assert.equal(searchProducts(state, { includeArchived: true }).length, 3);
});

test('backup then restore round trips the whole shop', () => {
  let state = seeded();
  state = sell(state, { productId: 'p1', qty: 2 }, { now: T0 + 60 }).state;
  state = stockIn(state, { productId: 'p2', qty: 4, note: 'توريد' }, { now: T0 + 70 }).state;
  state.settings.shopName = 'موبايلات النور';
  const text = exportJSON(state);
  const restored = importJSON(text);
  assert.deepEqual(restored.products, state.products);
  assert.deepEqual(restored.sales, state.sales);
  assert.deepEqual(restored.movements, state.movements);
  assert.equal(restored.settings.shopName, 'موبايلات النور');
  assert.equal(dashboard(restored).stockSale, dashboard(state).stockSale);
});

test('restore rejects files that are not backups', () => {
  assert.throws(() => importJSON('not json'), /مش JSON صالح/);
  assert.throws(() => importJSON('{"foo":1}'), /مفيش فيه قائمة أصناف/);
  assert.throws(() => importJSON('{"products":[{"price":10}]}'), /من غير اسم/);
});

test('restore repairs sloppy values instead of crashing', () => {
  const state = importJSON(JSON.stringify({
    products: [{ name: 'كيبل', price: '35.5', qty: '3', cost: null, category: 'weird' }],
  }));
  assert.equal(state.products[0].price, 3550);
  assert.equal(state.products[0].qty, 3);
  assert.equal(state.products[0].cost, 0);
  assert.equal(state.products[0].category, 'other');
  assert.equal(state.products[0].lowStock, 2);
  assert.deepEqual(state.sales, []);
});

test('CSV export has a BOM, Arabic headers and escapes commas', () => {
  let state = seeded();
  state = addProduct(state, { name: 'جراب, شفاف', category: 'accessories', price: '60', qty: 3 }, { now: T0 }).state;
  const csv = productsCSV(state);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('الاسم,النوع,الموديل'));
  assert.ok(csv.includes('"جراب, شفاف"'));
  assert.equal(csv.trim().split('\r\n').length, 5);
});
