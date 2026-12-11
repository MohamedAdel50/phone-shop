// Pure business logic for the shop: products, stock movements, sales, backup.
// No browser APIs in here, so it can be unit tested in Node.

import { parseAmount, formatAmount, formatEGP, lineTotal, sumAmounts } from './money.js';

export const CATEGORIES = ['phones', 'parts', 'accessories', 'other'];
export const DEFAULT_LOW_STOCK = 2;
export const DATA_VERSION = 1;

export const CATEGORY_LABELS = {
  phones: { ar: 'موبايلات', en: 'Phones' },
  parts: { ar: 'قطع غيار', en: 'Spare parts' },
  accessories: { ar: 'إكسسوارات', en: 'Accessories' },
  other: { ar: 'أخرى', en: 'Other' },
};

export const MOVEMENT_LABELS = {
  create: { ar: 'إضافة صنف', en: 'New product' },
  in: { ar: 'إضافة مخزون', en: 'Stock in' },
  sale: { ar: 'بيع', en: 'Sale' },
  adjust: { ar: 'جرد', en: 'Adjust' },
  edit: { ar: 'تعديل', en: 'Edit' },
  archive: { ar: 'أرشفة', en: 'Archive' },
};

let seq = 0;
export function makeId(prefix = 'id') {
  seq += 1;
  return `${prefix}_${Date.now().toString(36)}${seq.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function emptyState() {
  return {
    version: DATA_VERSION,
    settings: { shopName: 'محل الموبايلات', lang: 'ar', currency: 'ج.م' },
    products: [],
    movements: [],
    sales: [],
  };
}

function clone(state) {
  return structuredClone(state);
}

function toPiastres(value, fallback, field) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`${field} غير صالح`);
    return Math.round(value * 100);
  }
  try {
    return parseAmount(String(value));
  } catch {
    throw new Error(`${field} غير صالح`);
  }
}

function toInt(value, fallback, field) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(n) || !Number.isInteger(n)) throw new Error(`${field} لازم يكون رقم صحيح`);
  return n;
}

function requireProduct(state, productId) {
  const product = state.products.find((p) => p.id === productId);
  if (!product) throw new Error('الصنف مش موجود');
  return product;
}

function pushMovement(state, movement) {
  state.movements.unshift(movement);
  return state;
}

export function addProduct(state, input, opts = {}) {
  const now = opts.now ?? Date.now();
  const id = opts.id ?? makeId('p');
  const name = String(input.name ?? '').trim();
  if (!name) throw new Error('اسم الصنف مطلوب');
  const category = CATEGORIES.includes(input.category) ? input.category : 'other';
  const cost = toPiastres(input.cost, 0, 'سعر الشراء');
  const price = toPiastres(input.price, 0, 'سعر البيع');
  const qty = toInt(input.qty, 0, 'الكمية');
  const lowStock = toInt(input.lowStock, DEFAULT_LOW_STOCK, 'حد التنبيه');
  if (cost < 0 || price < 0) throw new Error('السعر ما ينفعش يكون بالسالب');
  if (qty < 0) throw new Error('الكمية ما تنفعش تكون بالسالب');
  if (lowStock < 0) throw new Error('حد التنبيه ما ينفعش يكون بالسالب');

  const next = clone(state);
  const product = {
    id,
    name,
    category,
    model: String(input.model ?? '').trim(),
    code: String(input.code ?? '').trim(),
    cost,
    price,
    qty,
    lowStock,
    archived: false,
    createdAt: now,
    updatedAt: now,
  };
  next.products.unshift(product);
  pushMovement(next, {
    id: makeId('m'),
    at: now,
    type: 'create',
    productId: id,
    productName: name,
    delta: qty,
    qtyAfter: qty,
    unitPrice: price,
    total: lineTotal(price, qty),
    note: '',
  });
  return { state: next, product };
}

export function updateProduct(state, productId, patch, opts = {}) {
  const now = opts.now ?? Date.now();
  const next = clone(state);
  const product = requireProduct(next, productId);
  if (patch.name !== undefined) {
    const name = String(patch.name).trim();
    if (!name) throw new Error('اسم الصنف مطلوب');
    product.name = name;
  }
  if (patch.category !== undefined) {
    if (!CATEGORIES.includes(patch.category)) throw new Error('نوع الصنف غير معروف');
    product.category = patch.category;
  }
  if (patch.model !== undefined) product.model = String(patch.model).trim();
  if (patch.code !== undefined) product.code = String(patch.code).trim();
  if (patch.cost !== undefined) {
    const cost = toPiastres(patch.cost, product.cost, 'سعر الشراء');
    if (cost < 0) throw new Error('السعر ما ينفعش يكون بالسالب');
    product.cost = cost;
  }
  if (patch.price !== undefined) {
    const price = toPiastres(patch.price, product.price, 'سعر البيع');
    if (price < 0) throw new Error('السعر ما ينفعش يكون بالسالب');
    product.price = price;
  }
  if (patch.lowStock !== undefined) {
    const lowStock = toInt(patch.lowStock, product.lowStock, 'حد التنبيه');
    if (lowStock < 0) throw new Error('حد التنبيه ما ينفعش يكون بالسالب');
    product.lowStock = lowStock;
  }
  if (patch.qty !== undefined) {
    // Direct quantity edits go through adjustStock so the ledger stays honest.
    const qty = toInt(patch.qty, product.qty, 'الكمية');
    if (qty !== product.qty) {
      next.products = state.products.map((p) => (p.id === productId ? product : p));
      return adjustStock(next, { productId, qty, note: 'تعديل من كارت الصنف' }, { now });
    }
  }
  product.updatedAt = now;
  pushMovement(next, {
    id: makeId('m'),
    at: now,
    type: 'edit',
    productId: product.id,
    productName: product.name,
    delta: 0,
    qtyAfter: product.qty,
    note: '',
  });
  return { state: next, product };
}

export function archiveProduct(state, productId, opts = {}) {
  const now = opts.now ?? Date.now();
  const next = clone(state);
  const product = requireProduct(next, productId);
  product.archived = true;
  product.updatedAt = now;
  pushMovement(next, {
    id: makeId('m'),
    at: now,
    type: 'archive',
    productId: product.id,
    productName: product.name,
    delta: 0,
    qtyAfter: product.qty,
    note: '',
  });
  return { state: next, product };
}

export function restoreProduct(state, productId, opts = {}) {
  const now = opts.now ?? Date.now();
  const next = clone(state);
  const product = requireProduct(next, productId);
  product.archived = false;
  product.updatedAt = now;
  return { state: next, product };
}

export function stockIn(state, input, opts = {}) {
  const now = opts.now ?? Date.now();
  const qty = toInt(input.qty, 0, 'الكمية');
  if (qty <= 0) throw new Error('الكمية لازم تكون أكبر من صفر');
  const next = clone(state);
  const product = requireProduct(next, input.productId);
  if (product.archived) throw new Error('الصنف مؤرشف، رجّعه الأول');
  if (input.unitCost !== undefined && input.unitCost !== null && input.unitCost !== '') {
    const unitCost = toPiastres(input.unitCost, product.cost, 'سعر الشراء');
    if (unitCost < 0) throw new Error('السعر ما ينفعش يكون بالسالب');
    product.cost = unitCost;
  }
  product.qty += qty;
  product.updatedAt = now;
  const movement = {
    id: opts.id ?? makeId('m'),
    at: now,
    type: 'in',
    productId: product.id,
    productName: product.name,
    delta: qty,
    qtyAfter: product.qty,
    unitPrice: product.cost,
    total: lineTotal(product.cost, qty),
    note: String(input.note ?? '').trim(),
  };
  pushMovement(next, movement);
  return { state: next, movement, product };
}

export function adjustStock(state, input, opts = {}) {
  const now = opts.now ?? Date.now();
  const qty = toInt(input.qty, 0, 'الكمية');
  if (qty < 0) throw new Error('الكمية ما تنفعش تكون بالسالب');
  const next = clone(state);
  const product = requireProduct(next, input.productId);
  const delta = qty - product.qty;
  product.qty = qty;
  product.updatedAt = now;
  const movement = {
    id: opts.id ?? makeId('m'),
    at: now,
    type: 'adjust',
    productId: product.id,
    productName: product.name,
    delta,
    qtyAfter: qty,
    note: String(input.note ?? '').trim(),
  };
  pushMovement(next, movement);
  return { state: next, movement, product };
}

export function sell(state, input, opts = {}) {
  const now = opts.now ?? Date.now();
  const qty = toInt(input.qty, 0, 'الكمية');
  if (qty <= 0) throw new Error('الكمية لازم تكون أكبر من صفر');
  const next = clone(state);
  const product = requireProduct(next, input.productId);
  if (product.archived) throw new Error('الصنف مؤرشف، ما ينفعش يتباع');
  if (qty > product.qty) {
    throw new Error(`الكمية المتاحة ${product.qty} بس`);
  }
  const unitPrice = input.unitPrice === undefined || input.unitPrice === null || input.unitPrice === ''
    ? product.price
    : toPiastres(input.unitPrice, product.price, 'سعر البيع');
  if (unitPrice < 0) throw new Error('السعر ما ينفعش يكون بالسالب');

  product.qty -= qty;
  product.updatedAt = now;
  const sale = {
    id: opts.id ?? makeId('s'),
    at: now,
    productId: product.id,
    productName: product.name,
    qty,
    unitPrice,
    unitCost: product.cost,
    total: lineTotal(unitPrice, qty),
    note: String(input.note ?? '').trim(),
  };
  next.sales.unshift(sale);
  pushMovement(next, {
    id: makeId('m'),
    at: now,
    type: 'sale',
    productId: product.id,
    productName: product.name,
    delta: -qty,
    qtyAfter: product.qty,
    unitPrice,
    total: sale.total,
    note: sale.note,
  });
  return { state: next, sale, product };
}

export function lowStockProducts(state) {
  return state.products
    .filter((p) => !p.archived && p.qty <= p.lowStock)
    .sort((a, b) => a.qty - b.qty || a.name.localeCompare(b.name, 'ar'));
}

export function searchProducts(state, options = {}) {
  const query = String(options.query ?? '').trim().toLowerCase();
  const category = options.category ?? 'all';
  const includeArchived = Boolean(options.includeArchived);
  let list = state.products.filter((p) => (includeArchived ? true : !p.archived));
  if (category !== 'all') list = list.filter((p) => p.category === category);
  if (query) {
    list = list.filter((p) =>
      [p.name, p.model, p.code].some((field) => String(field || '').toLowerCase().includes(query)),
    );
  }
  const sort = options.sort ?? 'newest';
  const byName = (a, b) => a.name.localeCompare(b.name, 'ar');
  const sorters = {
    newest: (a, b) => b.createdAt - a.createdAt,
    name: byName,
    'qty-asc': (a, b) => a.qty - b.qty || byName(a, b),
    'qty-desc': (a, b) => b.qty - a.qty || byName(a, b),
    'price-desc': (a, b) => b.price - a.price || byName(a, b),
    'value-desc': (a, b) => b.price * b.qty - a.price * a.qty || byName(a, b),
  };
  return list.sort(sorters[sort] ?? sorters.newest);
}

export function dashboard(state, range = {}) {
  const from = range.from ?? 0;
  const to = range.to ?? Number.MAX_SAFE_INTEGER;
  const sales = state.sales.filter((s) => s.at >= from && s.at < to);
  const active = state.products.filter((p) => !p.archived);
  const stockCost = sumAmounts(active.map((p) => p.cost * p.qty));
  const stockSale = sumAmounts(active.map((p) => p.price * p.qty));
  const low = lowStockProducts(state);
  const profit = sumAmounts(sales.map((s) => (s.unitPrice - s.unitCost) * s.qty));
  return {
    salesCount: sales.length,
    unitsSold: sales.reduce((n, s) => n + s.qty, 0),
    salesTotal: sumAmounts(sales.map((s) => s.total)),
    profit,
    stockCost,
    stockSale,
    lowStockCount: low.length,
    lowStock: low,
    productCount: active.length,
  };
}

export function dayRange(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return { from: start.getTime(), to: end.getTime() };
}

export function exportJSON(state) {
  const clean = {
    version: DATA_VERSION,
    exportedAt: new Date().toISOString(),
    settings: state.settings,
    products: state.products,
    movements: state.movements,
    sales: state.sales,
  };
  return JSON.stringify(clean, null, 2);
}

/** Backups store piastres as integers; a string is read as pounds the way a human typed it. */
function amountFromBackup(value, fallback = 0) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.round(value));
  if (typeof value === 'string' && value.trim() !== '') {
    try {
      return Math.max(0, parseAmount(value));
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function normalizeProduct(raw, index) {
  if (!raw || typeof raw !== 'object') throw new Error(`الصنف رقم ${index + 1} غير صالح`);
  const name = String(raw.name ?? '').trim();
  if (!name) throw new Error(`الصنف رقم ${index + 1} من غير اسم`);
  const category = CATEGORIES.includes(raw.category) ? raw.category : 'other';
  return {
    id: String(raw.id ?? makeId('p')),
    name,
    category,
    model: String(raw.model ?? ''),
    code: String(raw.code ?? ''),
    cost: amountFromBackup(raw.cost),
    price: amountFromBackup(raw.price),
    qty: Math.max(0, Math.round(Number(raw.qty) || 0)),
    lowStock: Math.max(0, Math.round(Number(raw.lowStock ?? DEFAULT_LOW_STOCK) || 0)),
    archived: Boolean(raw.archived),
    createdAt: Number(raw.createdAt) || Date.now(),
    updatedAt: Number(raw.updatedAt) || Number(raw.createdAt) || Date.now(),
  };
}

function normalizeSale(raw) {
  return {
    id: String(raw.id ?? makeId('s')),
    at: Number(raw.at) || Date.now(),
    productId: String(raw.productId ?? ''),
    productName: String(raw.productName ?? ''),
    qty: Math.max(0, Math.round(Number(raw.qty) || 0)),
    unitPrice: amountFromBackup(raw.unitPrice),
    unitCost: amountFromBackup(raw.unitCost),
    total: amountFromBackup(raw.total),
    note: String(raw.note ?? ''),
  };
}

function normalizeMovement(raw) {
  return {
    id: String(raw.id ?? makeId('m')),
    at: Number(raw.at) || Date.now(),
    type: MOVEMENT_LABELS[raw.type] ? raw.type : 'adjust',
    productId: String(raw.productId ?? ''),
    productName: String(raw.productName ?? ''),
    delta: Math.round(Number(raw.delta) || 0),
    qtyAfter: Math.max(0, Math.round(Number(raw.qtyAfter) || 0)),
    unitPrice: Number.isFinite(Number(raw.unitPrice)) ? Math.round(Number(raw.unitPrice)) : undefined,
    total: Number.isFinite(Number(raw.total)) ? Math.round(Number(raw.total)) : undefined,
    note: String(raw.note ?? ''),
  };
}

/** Read a backup file back into a usable state. Throws a readable Arabic error. */
export function importJSON(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('الملف مش JSON صالح، تأكد إنه ملف نسخة احتياطية من التطبيق');
  }
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.products)) {
    throw new Error('الملف مالوش علاقة بالتطبيق: مفيش فيه قائمة أصناف');
  }
  const state = emptyState();
  if (raw.settings && typeof raw.settings === 'object') {
    state.settings = {
      shopName: String(raw.settings.shopName ?? state.settings.shopName).slice(0, 80) || state.settings.shopName,
      lang: raw.settings.lang === 'en' ? 'en' : 'ar',
      currency: String(raw.settings.currency ?? state.settings.currency).slice(0, 8) || state.settings.currency,
    };
  }
  state.products = raw.products.map(normalizeProduct);
  state.sales = Array.isArray(raw.sales) ? raw.sales.filter((s) => s && typeof s === 'object').map(normalizeSale) : [];
  state.movements = Array.isArray(raw.movements)
    ? raw.movements.filter((m) => m && typeof m === 'object').map(normalizeMovement)
    : [];
  return state;
}

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Product list as CSV, with a BOM so Excel opens the Arabic correctly. */
export function productsCSV(state) {
  const header = ['الاسم', 'النوع', 'الموديل', 'الكود/IMEI', 'سعر الشراء', 'سعر البيع', 'الكمية', 'حد التنبيه', 'قيمة الشراء', 'قيمة البيع'];
  const rows = state.products
    .filter((p) => !p.archived)
    .map((p) => [
      p.name,
      CATEGORY_LABELS[p.category]?.ar ?? p.category,
      p.model,
      p.code,
      formatAmount(p.cost),
      formatAmount(p.price),
      p.qty,
      p.lowStock,
      formatAmount(p.cost * p.qty),
      formatAmount(p.price * p.qty),
    ]);
  return '\uFEFF' + [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export { formatAmount, formatEGP, parseAmount, lineTotal, sumAmounts };
