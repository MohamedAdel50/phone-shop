// UI for the phone shop app. Plain DOM, no framework, no build step.

import {
  CATEGORIES, CATEGORY_LABELS, MOVEMENT_LABELS, DATA_VERSION,
  emptyState, addProduct, updateProduct, archiveProduct, restoreProduct,
  stockIn, adjustStock, sell, searchProducts, dashboard,
  dayRange, exportJSON, importJSON, productsCSV,
} from './model.js';
import { formatAmount, formatEGP, parseAmount } from './money.js';
import { loadState, saveState, requestPersistence } from './db.js';

const T = {
  ar: {
    'app.title': 'محل الموبايلات - مخزون وبيع',
    'nav.dashboard': 'الرئيسية',
    'nav.products': 'الأصناف',
    'nav.sell': 'بيع',
    'nav.movements': 'الحركة',
    'dash.today': 'مبيعات النهاردة',
    'dash.salesSub': '{n} عملية · {q} قطعة',
    'dash.profit': 'مكسب النهاردة',
    'dash.stockSale': 'قيمة المخزون بسعر البيع',
    'dash.stockCost': 'قيمة المخزون بسعر الشراء',
    'dash.stockSub': '{n} صنف في المحل',
    'dash.lowCard': 'أصناف محتاجة توريد',
    'dash.lowSub': '{n} صنف تحت حد التنبيه',
    'dash.lowTitle': 'محتاج توريد',
    'dash.recent': 'آخر الحركة',
    'dash.noMovements': 'مفيش حركة لسه',
    'dash.emptyTitle': 'ابدأ بإضافة أول صنف',
    'dash.emptyBody': 'ضيف اللي عندك في المحل، وبعدها كل بيعة هتخصم من المخزون لوحدها.',
    'dash.addFirst': 'إضافة أول صنف',
    'dash.allGood': 'كل الأصناف فوق حد التنبيه',
    'products.search': 'ابحث بالاسم أو الموديل أو الكود',
    'products.add': 'صنف جديد',
    'products.empty': 'مفيش أصناف مطابقة للبحث',
    'products.emptyAll': 'مفيش أصناف لسه. اضغط + وضيف أول صنف.',
    'products.count': '{n} صنف',
    'products.sort': 'الترتيب',
    'sort.newest': 'الأحدث',
    'sort.name': 'الاسم',
    'sort.qtyAsc': 'الكمية الأقل',
    'sort.qtyDesc': 'الكمية الأكثر',
    'sort.priceDesc': 'السعر الأعلى',
    'sort.valueDesc': 'قيمة المخزون',
    'cat.all': 'الكل',
    'cat.phones': 'موبايلات',
    'cat.parts': 'قطع غيار',
    'cat.accessories': 'إكسسوارات',
    'cat.other': 'أخرى',
    'product.cost': 'سعر الشراء',
    'product.price': 'سعر البيع',
    'product.qty': 'الكمية',
    'product.lowStock': 'تنبيه عند',
    'product.code': 'كود / IMEI',
    'product.model': 'الموديل',
    'product.category': 'النوع',
    'product.margin': 'المكسب في القطعة',
    'product.stockValue': 'قيمة المخزون',
    'product.history': 'حركة الصنف',
    'product.sell': 'بيع',
    'product.stockIn': 'توريد',
    'product.adjust': 'جرد',
    'product.edit': 'تعديل',
    'product.archive': 'أرشفة',
    'product.restore': 'رجوع للمخزون',
    'product.archivedTag': 'مؤرشف',
    'product.save': 'حفظ الصنف',
    'product.add': 'إضافة الصنف',
    'product.name': 'اسم الصنف',
    'product.namePlaceholder': 'مثال: شاحن سامسونج 25 وات',
    'product.optional': 'اختياري',
    'sell.pick': 'اختار الصنف اللي بيتباع',
    'sell.search': 'ابحث عن صنف',
    'sell.qty': 'الكمية',
    'sell.unitPrice': 'سعر البيع للقطعة',
    'sell.total': 'الإجمالي',
    'sell.confirm': 'تم البيع',
    'sell.available': 'المتاح {n}',
    'sell.over': 'الكمية المتاحة {n} بس',
    'sell.empty': 'مفيش أصناف لسه. ضيف أصناف من تاب الأصناف الأول.',
    'sell.done': 'تم البيع: {name}',
    'sell.sheetTitle': 'بيع {name}',
    'stock.title': 'توريد مخزون',
    'stock.qty': 'الكمية اللي داخلة',
    'stock.unitCost': 'سعر الشراء للقطعة',
    'stock.note': 'ملاحظة',
    'stock.notePlaceholder': 'رقم فاتورة، اسم المورد...',
    'stock.confirm': 'إضافة للمخزون',
    'stock.done': 'تم توريد {n} قطعة',
    'adjust.title': 'جرد الصنف',
    'adjust.qty': 'الكمية الفعلية في المحل',
    'adjust.confirm': 'حفظ الجرد',
    'adjust.done': 'تم تعديل المخزون',
    'move.title': 'حركة المخزون',
    'move.all': 'الكل',
    'move.empty': 'مفيش حركة في الفلتر ده',
    'settings.title': 'الإعدادات',
    'settings.shopName': 'اسم المحل',
    'settings.save': 'حفظ الاسم',
    'settings.nameSaved': 'تم حفظ اسم المحل',
    'settings.language': 'اللغة',
    'settings.data': 'النسخ الاحتياطي',
    'settings.backup': 'تنزيل نسخة احتياطية',
    'settings.restore': 'استرجاع من نسخة',
    'settings.csv': 'تصدير الأصناف CSV',
    'settings.clear': 'مسح كل البيانات',
    'settings.clearConfirm': 'متأكد؟ ده هيمسح كل الأصناف والمبيعات من الجهاز. خد نسخة احتياطية الأول.',
    'settings.restoreConfirm': 'الاسترجاع هيستبدل البيانات الحالية باللي في الملف. نكمل؟',
    'settings.summary': '{p} صنف · {m} حركة · {s} عملية بيع',
    'settings.limitsTitle': 'حدود لازم تعرفها',
    'settings.limits': 'البيانات محفوظة على الجهاز ده بس. لو مسحت بيانات المتصفح أو غيّرت الموبايل من غير نسخة احتياطية، البيانات تروح. نزّل نسخة كل فترة، وحطها على جوجل درايف أو ابعتها لنفسك على واتساب.',
    'settings.backupDone': 'نزلت النسخة الاحتياطية',
    'settings.restoreDone': 'تم الاسترجاع',
    'settings.csvDone': 'تم تصدير ملف CSV',
    'settings.badFile': 'الملف مش نسخة احتياطية صالحة',
    'settings.clearDone': 'تم مسح البيانات',
    'settings.about': 'نسخة {v} · التصميم: م. محمد عادل',
    'settings.install': 'تقدر تثبّته على الشاشة الرئيسية من قائمة المتصفح: إضافة إلى الشاشة الرئيسية.',
    'common.cancel': 'إلغاء',
    'common.close': 'إغلاق',
    'common.delete': 'مسح',
    'common.error': 'حصل خطأ، حاول تاني',
    'toast.saved': 'تم الحفظ',
    'toast.updated': 'التطبيق اتحدّث، اقفل وافتح التطبيق تاني',
    'unit.pieces': 'قطعة',
  },
  en: {
    'app.title': 'Phone Shop - Stock and Sales',
    'nav.dashboard': 'Home',
    'nav.products': 'Products',
    'nav.sell': 'Sell',
    'nav.movements': 'Ledger',
    'dash.today': "Today's sales",
    'dash.salesSub': '{n} sales · {q} items',
    'dash.profit': "Today's profit",
    'dash.stockSale': 'Stock value at sale price',
    'dash.stockCost': 'Stock value at cost',
    'dash.stockSub': '{n} products',
    'dash.lowCard': 'Needs restocking',
    'dash.lowSub': '{n} products at or below the alert level',
    'dash.lowTitle': 'Low stock',
    'dash.recent': 'Recent activity',
    'dash.noMovements': 'No activity yet',
    'dash.emptyTitle': 'Add your first product',
    'dash.emptyBody': 'Add what you have in the shop, then every sale takes stock out by itself.',
    'dash.addFirst': 'Add first product',
    'dash.allGood': 'Everything is above its alert level',
    'products.search': 'Search name, model or code',
    'products.add': 'New product',
    'products.empty': 'No products match that search',
    'products.emptyAll': 'No products yet. Tap + to add the first one.',
    'products.count': '{n} products',
    'products.sort': 'Sort',
    'sort.newest': 'Newest',
    'sort.name': 'Name',
    'sort.qtyAsc': 'Lowest stock',
    'sort.qtyDesc': 'Highest stock',
    'sort.priceDesc': 'Highest price',
    'sort.valueDesc': 'Stock value',
    'cat.all': 'All',
    'cat.phones': 'Phones',
    'cat.parts': 'Spare parts',
    'cat.accessories': 'Accessories',
    'cat.other': 'Other',
    'product.cost': 'Cost price',
    'product.price': 'Sale price',
    'product.qty': 'Quantity',
    'product.lowStock': 'Alert at',
    'product.code': 'Code / IMEI',
    'product.model': 'Model',
    'product.category': 'Category',
    'product.margin': 'Margin per unit',
    'product.stockValue': 'Stock value',
    'product.history': 'Product history',
    'product.sell': 'Sell',
    'product.stockIn': 'Stock in',
    'product.adjust': 'Adjust',
    'product.edit': 'Edit',
    'product.archive': 'Archive',
    'product.restore': 'Back to stock',
    'product.archivedTag': 'Archived',
    'product.save': 'Save product',
    'product.add': 'Add product',
    'product.name': 'Product name',
    'product.namePlaceholder': 'e.g. Samsung 25W charger',
    'product.optional': 'optional',
    'sell.pick': 'Pick the product being sold',
    'sell.search': 'Search a product',
    'sell.qty': 'Quantity',
    'sell.unitPrice': 'Sale price per unit',
    'sell.total': 'Total',
    'sell.confirm': 'Complete sale',
    'sell.available': '{n} in stock',
    'sell.over': 'Only {n} in stock',
    'sell.empty': 'No products yet. Add products from the Products tab first.',
    'sell.done': 'Sold: {name}',
    'sell.sheetTitle': 'Sell {name}',
    'stock.title': 'Stock in',
    'stock.qty': 'Quantity coming in',
    'stock.unitCost': 'Cost per unit',
    'stock.note': 'Note',
    'stock.notePlaceholder': 'Invoice number, supplier...',
    'stock.confirm': 'Add to stock',
    'stock.done': 'Added {n} items',
    'adjust.title': 'Count stock',
    'adjust.qty': 'Actual quantity on the shelf',
    'adjust.confirm': 'Save count',
    'adjust.done': 'Stock updated',
    'move.title': 'Stock ledger',
    'move.all': 'All',
    'move.empty': 'Nothing in this filter',
    'settings.title': 'Settings',
    'settings.shopName': 'Shop name',
    'settings.save': 'Save name',
    'settings.nameSaved': 'Shop name saved',
    'settings.language': 'Language',
    'settings.data': 'Backup',
    'settings.backup': 'Download a backup',
    'settings.restore': 'Restore from a backup',
    'settings.csv': 'Export products as CSV',
    'settings.clear': 'Erase all data',
    'settings.clearConfirm': 'Sure? This erases every product and sale on this device. Take a backup first.',
    'settings.restoreConfirm': 'Restoring replaces the data on this device with the file. Continue?',
    'settings.summary': '{p} products · {m} ledger rows · {s} sales',
    'settings.limitsTitle': 'Limits worth knowing',
    'settings.limits': 'The data lives in this browser only. If site data is cleared, or you change phones without a backup, it is gone. Download a backup now and then and keep it in Drive or send it to yourself on WhatsApp.',
    'settings.backupDone': 'Backup downloaded',
    'settings.restoreDone': 'Restored',
    'settings.csvDone': 'CSV exported',
    'settings.badFile': 'That file is not a valid backup',
    'settings.clearDone': 'All data erased',
    'settings.about': 'v{v} · Designed by Eng. Mohamed Adel',
    'settings.install': 'Install it on the home screen from the browser menu: Add to Home screen.',
    'common.cancel': 'Cancel',
    'common.close': 'Close',
    'common.delete': 'Erase',
    'common.error': 'Something went wrong, try again',
    'toast.saved': 'Saved',
    'toast.updated': 'App updated, close and open it again',
    'unit.pieces': 'items',
  },
};

let state = emptyState();
let lang = 'ar';
const ui = { view: 'dashboard', query: '', category: 'all', sort: 'newest', moveFilter: 'all', editingId: null };

const viewEl = document.getElementById('view');
const shopNameEl = document.getElementById('shopName');
const todayLabelEl = document.getElementById('todayLabel');
const tabbarEl = document.getElementById('tabbar');
const sheetRoot = document.getElementById('sheetRoot');
const toastEl = document.getElementById('toast');
const langBtn = document.getElementById('langBtn');

function t(key, vars) {
  let text = (T[lang] && T[lang][key]) || T.ar[key] || key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) text = text.split(`{${name}}`).join(String(value));
  }
  return text;
}

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (piastres) => formatEGP(piastres, state.settings.currency || 'ج.م');
const catLabel = (category) => (CATEGORY_LABELS[category] ? CATEGORY_LABELS[category][lang] : category);
const moveLabel = (type) => (MOVEMENT_LABELS[type] ? MOVEMENT_LABELS[type][lang] : type);

function locale() {
  return lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB';
}

function fmtTime(ts) {
  return new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
}

function fmtDay(ts) {
  const date = new Date(ts);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return fmtTime(ts);
  return new Intl.DateTimeFormat(locale(), { day: '2-digit', month: 'short' }).format(date) + ' · ' + fmtTime(ts);
}

function todayHeader() {
  return new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
}

/* ---------------- toast ---------------- */

let toastTimer = null;
function toast(message, isError = false) {
  toastEl.textContent = message;
  toastEl.classList.toggle('err', isError);
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2600);
}

/* ---------------- sheets ---------------- */

function closeSheet() {
  sheetRoot.innerHTML = '';
  ui.editingId = null;
}

function openSheet(title, subtitle, bodyHtml) {
  sheetRoot.innerHTML = `
    <div class="sheet-backdrop" data-action="backdrop">
      <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="sheet-handle"></div>
        <h2>${esc(title)}</h2>
        ${subtitle ? `<p class="sheet-sub">${esc(subtitle)}</p>` : ''}
        <div id="sheetError" class="error-text" hidden></div>
        ${bodyHtml}
      </div>
    </div>`;
}

function sheetError(message) {
  const box = document.getElementById('sheetError');
  if (!box) return;
  box.textContent = message;
  box.hidden = false;
}

function clearSheetError() {
  const box = document.getElementById('sheetError');
  if (box) box.hidden = true;
}

/* ---------------- rendering ---------------- */

function render() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('app.title');
  shopNameEl.textContent = state.settings.shopName;
  todayLabelEl.textContent = todayHeader();
  langBtn.textContent = lang === 'ar' ? 'EN' : 'ع';
  for (const button of tabbarEl.querySelectorAll('[data-nav]')) {
    if (button.dataset.nav === ui.view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  const views = { dashboard: viewDashboard, products: viewProducts, sell: viewSell, movements: viewMovements };
  viewEl.innerHTML = (views[ui.view] || viewDashboard)();
}

function cardHtml(label, value, sub, variant = '') {
  return `<div class="card ${variant}">
    <span class="card-label">${esc(label)}</span>
    <strong class="card-value">${esc(value)}</strong>
    ${sub ? `<span class="card-sub">${esc(sub)}</span>` : ''}
  </div>`;
}

function movementRow(movement) {
  const deltaText = movement.delta === 0 ? '0' : movement.delta > 0 ? `+${movement.delta}` : `${movement.delta}`;
  return `<li><div class="row">
    <div class="row-main">
      <span class="row-title">${esc(movement.productName)}</span>
      <span class="row-sub">${esc(fmtDay(movement.at))}${movement.note ? ' · ' + esc(movement.note) : ''}</span>
    </div>
    <div class="row-side">
      <span class="pill ${esc(movement.type)}">${esc(moveLabel(movement.type))}</span>
      <span class="row-amount">${esc(deltaText)}</span>
    </div>
  </div></li>`;
}

function movementList(list, emptyText) {
  if (!list.length) return `<p class="empty">${esc(emptyText)}</p>`;
  return `<ul class="rows">${list.map(movementRow).join('')}</ul>`;
}

function viewDashboard() {
  const today = dashboard(state, dayRange(new Date()));
  const all = dashboard(state);
  if (!state.products.length) {
    return `<section class="panel" style="margin-top:12px">
      <div class="empty">
        <h2 style="font-size:1.05rem;margin-bottom:6px">${esc(t('dash.emptyTitle'))}</h2>
        <p style="margin-bottom:14px">${esc(t('dash.emptyBody'))}</p>
        <button class="btn btn-primary" data-action="add-product">${esc(t('dash.addFirst'))}</button>
      </div>
    </section>`;
  }
  const low = today.lowStock;
  return `
    <section class="cards">
      ${cardHtml(t('dash.today'), money(today.salesTotal), t('dash.salesSub', { n: today.salesCount, q: today.unitsSold }), 'card-hero')}
      ${cardHtml(t('dash.profit'), money(today.profit), t('dash.stockSub', { n: all.productCount }))}
      ${cardHtml(t('dash.stockSale'), money(all.stockSale), t('dash.stockCost') + ': ' + money(all.stockCost))}
      ${cardHtml(t('dash.lowCard'), String(low.length), low.length ? t('dash.lowSub', { n: low.length }) : t('dash.allGood'), low.length ? 'warn' : '')}
    </section>

    <div class="section-title"><span>${esc(t('dash.lowTitle'))}</span><small>${esc(t('products.count', { n: low.length }))}</small></div>
    <section class="panel">
      ${low.length ? `<ul class="rows">${low.slice(0, 6).map((p) => `
        <li><button class="row" data-action="open-product" data-id="${esc(p.id)}">
          <span class="avatar ${esc(p.category)}">${esc(p.name.trim().charAt(0))}</span>
          <span class="row-main">
            <span class="row-title">${esc(p.name)}</span>
            <span class="row-sub">${esc(catLabel(p.category))}${p.model ? ' · ' + esc(p.model) : ''}</span>
          </span>
          <span class="row-side"><span class="pill qty low">${p.qty}</span><span class="row-amount">${esc(money(p.price))}</span></span>
        </button></li>`).join('')}</ul>` : `<p class="empty">${esc(t('dash.allGood'))}</p>`}
    </section>

    <div class="section-title"><span>${esc(t('dash.recent'))}</span></div>
    <section class="panel">
      ${movementList(state.movements.slice(0, 6), t('dash.noMovements'))}
    </section>`;
}

function categoryChips() {
  const options = ['all', ...CATEGORIES];
  return `<div class="chips">${options.map((category) => `
    <button class="chip" data-action="filter-category" data-category="${esc(category)}" aria-pressed="${ui.category === category}">
      ${esc(category === 'all' ? t('cat.all') : catLabel(category))}
    </button>`).join('')}</div>`;
}

function productRow(p) {
  const low = p.qty <= p.lowStock;
  return `<button class="product" data-action="open-product" data-id="${esc(p.id)}">
    <span class="avatar ${esc(p.category)}">${esc(p.name.trim().charAt(0))}</span>
    <span class="row-main">
      <span class="row-title">${esc(p.name)}</span>
      <span class="row-sub">${esc(catLabel(p.category))}${p.model ? ' · ' + esc(p.model) : ''}${p.code ? ' · ' + esc(p.code) : ''}</span>
    </span>
    <span class="row-side">
      <span class="row-amount">${esc(money(p.price))}</span>
      <span class="pill qty ${low ? 'low' : ''}">${p.qty}</span>
    </span>
  </button>`;
}

function productListHtml() {
  const list = searchProducts(state, { query: ui.query, category: ui.category, sort: ui.sort });
  if (!list.length) {
    return `<p class="empty">${esc(state.products.length ? t('products.empty') : t('products.emptyAll'))}</p>`;
  }
  return `<div class="prodlist">${list.map(productRow).join('')}</div>`;
}

function viewProducts() {
  const sorts = ['newest', 'name', 'qtyAsc', 'qtyDesc', 'priceDesc', 'valueDesc'];
  return `
    <div class="toolbar">
      <input type="search" id="productSearch" value="${esc(ui.query)}" placeholder="${esc(t('products.search'))}" aria-label="${esc(t('products.search'))}">
      <select id="sortSelect" aria-label="${esc(t('products.sort'))}">
        ${sorts.map((key) => `<option value="${key}" ${ui.sort === key ? 'selected' : ''}>${esc(t('sort.' + key))}</option>`).join('')}
      </select>
    </div>
    ${categoryChips()}
    <div id="productList">${productListHtml()}</div>
    <button class="fab" data-action="add-product" aria-label="${esc(t('products.add'))}">+</button>`;
}

function sellListHtml(list) {
  if (!state.products.length) return `<p class="empty">${esc(t('sell.empty'))}</p>`;
  if (!list.length) return `<p class="empty">${esc(t('products.empty'))}</p>`;
  return `<div class="prodlist">${list.map((p) => `
    <button class="product" data-action="open-sell" data-id="${esc(p.id)}">
      <span class="avatar ${esc(p.category)}">${esc(p.name.trim().charAt(0))}</span>
      <span class="row-main">
        <span class="row-title">${esc(p.name)}</span>
        <span class="row-sub">${esc(t('sell.available', { n: p.qty }))}${p.model ? ' · ' + esc(p.model) : ''}</span>
      </span>
      <span class="row-side"><span class="row-amount">${esc(money(p.price))}</span></span>
    </button>`).join('')}</div>`;
}

function viewSell() {
  const list = searchProducts(state, { query: ui.query, category: ui.category, sort: 'name' });
  return `
    <div class="toolbar">
      <input type="search" id="sellSearch" value="${esc(ui.query)}" placeholder="${esc(t('sell.search'))}" aria-label="${esc(t('sell.search'))}">
    </div>
    ${categoryChips()}
    <div class="section-title"><span>${esc(t('sell.pick'))}</span></div>
    <div id="sellList">${sellListHtml(list)}</div>`;
}

function viewMovements() {
  const filters = ['all', 'sale', 'in', 'adjust', 'create'];
  const list = ui.moveFilter === 'all' ? state.movements : state.movements.filter((m) => m.type === ui.moveFilter);
  return `
    <div class="chips">${filters.map((key) => `
      <button class="chip" data-action="filter-move" data-type="${key}" aria-pressed="${ui.moveFilter === key}">
        ${esc(key === 'all' ? t('move.all') : moveLabel(key))}
      </button>`).join('')}</div>
    <section class="panel">${movementList(list.slice(0, 200), t('move.empty'))}</section>`;
}

/* ---------------- sheets for a product ---------------- */

function productSheet(id) {
  const p = state.products.find((item) => item.id === id);
  if (!p) return;
  const history = state.movements.filter((m) => m.productId === id).slice(0, 8);
  const body = `
    <dl class="kv">
      <dt>${esc(t('product.price'))}</dt><dd>${esc(money(p.price))}</dd>
      <dt>${esc(t('product.cost'))}</dt><dd>${esc(money(p.cost))}</dd>
      <dt>${esc(t('product.margin'))}</dt><dd>${esc(money(p.price - p.cost))}</dd>
      <dt>${esc(t('product.qty'))}</dt><dd>${p.qty} ${esc(t('unit.pieces'))}${p.archived ? ' · ' + esc(t('product.archivedTag')) : ''}</dd>
      <dt>${esc(t('product.stockValue'))}</dt><dd>${esc(money(p.price * p.qty))}</dd>
      ${p.model ? `<dt>${esc(t('product.model'))}</dt><dd>${esc(p.model)}</dd>` : ''}
      ${p.code ? `<dt>${esc(t('product.code'))}</dt><dd>${esc(p.code)}</dd>` : ''}
      <dt>${esc(t('product.category'))}</dt><dd>${esc(catLabel(p.category))}</dd>
    </dl>
    ${p.archived ? `
      <button class="btn" data-action="restore-product" data-id="${esc(p.id)}">${esc(t('product.restore'))}</button>
    ` : `
      <div class="btn-row">
        <button class="btn btn-primary" data-action="open-sell" data-id="${esc(p.id)}" ${p.qty <= 0 ? 'disabled' : ''}>${esc(t('product.sell'))}</button>
        <button class="btn" data-action="open-stock-in" data-id="${esc(p.id)}">${esc(t('product.stockIn'))}</button>
      </div>
      <div class="btn-row">
        <button class="btn" data-action="open-adjust" data-id="${esc(p.id)}">${esc(t('product.adjust'))}</button>
        <button class="btn" data-action="edit-product" data-id="${esc(p.id)}">${esc(t('product.edit'))}</button>
      </div>
      <div class="btn-row">
        <button class="btn btn-danger" data-action="archive-product" data-id="${esc(p.id)}">${esc(t('product.archive'))}</button>
      </div>
    `}
    <div class="section-title"><span>${esc(t('product.history'))}</span></div>
    <section class="panel" style="box-shadow:none">${movementList(history, t('dash.noMovements'))}</section>`;
  openSheet(p.name, catLabel(p.category), body);
}

function productFormSheet(id) {
  const p = id ? state.products.find((item) => item.id === id) : null;
  ui.editingId = id || null;
  const body = `
    <form data-form="product" novalidate>
      <div class="field">
        <label for="f-name">${esc(t('product.name'))}</label>
        <input id="f-name" name="name" required value="${esc(p ? p.name : '')}" placeholder="${esc(t('product.namePlaceholder'))}">
      </div>
      <div class="field-row">
        <div class="field">
          <label for="f-category">${esc(t('product.category'))}</label>
          <select id="f-category" name="category">
            ${CATEGORIES.map((c) => `<option value="${c}" ${p && p.category === c ? 'selected' : ''}>${esc(catLabel(c))}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-model">${esc(t('product.model'))} (${esc(t('product.optional'))})</label>
          <input id="f-model" name="model" value="${esc(p ? p.model : '')}">
        </div>
      </div>
      <div class="field-row">
        <div class="field">
          <label for="f-cost">${esc(t('product.cost'))}</label>
          <input id="f-cost" name="cost" inputmode="decimal" value="${esc(p ? formatAmount(p.cost) : '')}" placeholder="0.00">
        </div>
        <div class="field">
          <label for="f-price">${esc(t('product.price'))}</label>
          <input id="f-price" name="price" inputmode="decimal" value="${esc(p ? formatAmount(p.price) : '')}" placeholder="0.00">
        </div>
      </div>
      <div class="field-row">
        <div class="field">
          <label for="f-qty">${esc(t('product.qty'))}</label>
          <input id="f-qty" name="qty" inputmode="numeric" value="${p ? p.qty : 0}">
        </div>
        <div class="field">
          <label for="f-low">${esc(t('product.lowStock'))}</label>
          <input id="f-low" name="lowStock" inputmode="numeric" value="${p ? p.lowStock : 2}">
        </div>
      </div>
      <div class="field">
        <label for="f-code">${esc(t('product.code'))} (${esc(t('product.optional'))})</label>
        <input id="f-code" name="code" value="${esc(p ? p.code : '')}" inputmode="numeric">
      </div>
      <button class="btn btn-primary" type="submit">${esc(p ? t('product.save') : t('product.add'))}</button>
    </form>`;
  openSheet(p ? t('product.edit') : t('products.add'), p ? p.name : '', body);
}

function sellSheet(id) {
  const p = state.products.find((item) => item.id === id);
  if (!p) return;
  if (p.qty <= 0) {
    toast(t('sell.over', { n: p.qty }), true);
    return;
  }
  const body = `
    <form data-form="sell" data-product-id="${esc(p.id)}" novalidate>
      <div class="field">
        <label for="sellQty">${esc(t('sell.qty'))} · ${esc(t('sell.available', { n: p.qty }))}</label>
        <div class="stepper">
          <button type="button" data-action="qty-step" data-step="-1" aria-label="-">−</button>
          <input id="sellQty" name="qty" inputmode="numeric" value="1" autocomplete="off">
          <button type="button" data-action="qty-step" data-step="1" aria-label="+">+</button>
        </div>
      </div>
      <div class="field">
        <label for="sellPrice">${esc(t('sell.unitPrice'))}</label>
        <input id="sellPrice" name="unitPrice" inputmode="decimal" value="${esc(formatAmount(p.price))}">
      </div>
      <div class="total-line"><span>${esc(t('sell.total'))}</span><strong id="sellTotal">${esc(money(p.price))}</strong></div>
      <button class="btn btn-primary" type="submit" id="sellSubmit">${esc(t('sell.confirm'))}</button>
    </form>`;
  openSheet(t('sell.sheetTitle', { name: p.name }), t('sell.available', { n: p.qty }), body);
  updateSellTotal();
}

function updateSellTotal() {
  const qtyEl = document.getElementById('sellQty');
  const priceEl = document.getElementById('sellPrice');
  const totalEl = document.getElementById('sellTotal');
  const submitEl = document.getElementById('sellSubmit');
  const form = document.querySelector('form[data-form="sell"]');
  if (!qtyEl || !priceEl || !totalEl || !form) return;
  const p = state.products.find((item) => item.id === form.dataset.productId);
  const qty = Number(qtyEl.value) || 0;
  let unitPrice = null;
  try {
    unitPrice = parseAmount(priceEl.value);
  } catch {
    unitPrice = null;
  }
  if (unitPrice === null) {
    totalEl.textContent = '—';
    if (submitEl) submitEl.disabled = true;
    return;
  }
  totalEl.textContent = money(unitPrice * Math.max(0, qty));
  const over = Boolean(p) && qty > p.qty;
  if (submitEl) submitEl.disabled = over || qty <= 0;
  if (over) sheetError(t('sell.over', { n: p.qty }));
  else clearSheetError();
}

function stockInSheet(id) {
  const p = state.products.find((item) => item.id === id);
  if (!p) return;
  const body = `
    <form data-form="stock-in" data-product-id="${esc(p.id)}" novalidate>
      <div class="field">
        <label for="inQty">${esc(t('stock.qty'))}</label>
        <input id="inQty" name="qty" inputmode="numeric" value="1" autocomplete="off">
      </div>
      <div class="field">
        <label for="inCost">${esc(t('stock.unitCost'))} (${esc(t('product.optional'))})</label>
        <input id="inCost" name="unitCost" inputmode="decimal" value="${esc(formatAmount(p.cost))}">
      </div>
      <div class="field">
        <label for="inNote">${esc(t('stock.note'))}</label>
        <input id="inNote" name="note" placeholder="${esc(t('stock.notePlaceholder'))}">
      </div>
      <button class="btn btn-primary" type="submit">${esc(t('stock.confirm'))}</button>
    </form>`;
  openSheet(t('stock.title'), p.name, body);
}

function adjustSheet(id) {
  const p = state.products.find((item) => item.id === id);
  if (!p) return;
  const body = `
    <form data-form="adjust" data-product-id="${esc(p.id)}" novalidate>
      <div class="field">
        <label for="adjQty">${esc(t('adjust.qty'))}</label>
        <input id="adjQty" name="qty" inputmode="numeric" value="${p.qty}" autocomplete="off">
      </div>
      <div class="field">
        <label for="adjNote">${esc(t('stock.note'))}</label>
        <input id="adjNote" name="note" placeholder="${esc(t('stock.notePlaceholder'))}">
      </div>
      <button class="btn btn-primary" type="submit">${esc(t('adjust.confirm'))}</button>
    </form>`;
  openSheet(t('adjust.title'), p.name, body);
}

function settingsSheet() {
  const body = `
    <div class="field">
      <label for="s-shop">${esc(t('settings.shopName'))}</label>
      <input id="s-shop" value="${esc(state.settings.shopName)}">
    </div>
    <button class="btn" data-action="save-shop-name">${esc(t('settings.save'))}</button>

    <div class="section-title"><span>${esc(t('settings.language'))}</span></div>
    <div class="chips">
      <button class="chip" data-action="set-lang" data-lang="ar" aria-pressed="${lang === 'ar'}">عربي</button>
      <button class="chip" data-action="set-lang" data-lang="en" aria-pressed="${lang === 'en'}">English</button>
    </div>

    <div class="section-title"><span>${esc(t('settings.data'))}</span><small>${esc(t('settings.summary', { p: state.products.length, m: state.movements.length, s: state.sales.length }))}</small></div>
    <div class="btn-row" style="flex-direction:column">
      <button class="btn btn-primary" data-action="backup">${esc(t('settings.backup'))}</button>
      <button class="btn" data-action="pick-restore">${esc(t('settings.restore'))}</button>
      <button class="btn" data-action="csv">${esc(t('settings.csv'))}</button>
    </div>
    <input type="file" id="restoreInput" accept="application/json,.json" hidden>

    <div class="section-title"><span>${esc(t('settings.limitsTitle'))}</span></div>
    <p class="hint">${esc(t('settings.limits'))}</p>
    <p class="hint">${esc(t('settings.install'))}</p>

    <div class="btn-row" style="margin-top:16px">
      <button class="btn btn-danger" data-action="clear-data">${esc(t('settings.clear'))}</button>
    </div>
    <p class="hint" style="text-align:center;margin-top:14px">${esc(t('settings.about', { v: DATA_VERSION }))}</p>`;
  openSheet(t('settings.title'), state.settings.shopName, body);
}

/* ---------------- persistence ---------------- */

let saveTimer = null;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveState(state); }, 120);
}

function commit(nextState, message) {
  state = nextState;
  lang = state.settings.lang === 'en' ? 'en' : 'ar';
  persist();
  closeSheet();
  render();
  if (message) toast(message);
}

/* ---------------- downloads ---------------- */

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function stamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
}

/* ---------------- events ---------------- */

document.addEventListener('click', (event) => {
  const navButton = event.target.closest('[data-nav]');
  if (navButton) {
    ui.view = navButton.dataset.nav;
    ui.query = '';
    closeSheet();
    render();
    window.scrollTo({ top: 0 });
    return;
  }
  if (event.target.classList && event.target.classList.contains('sheet-backdrop')) {
    closeSheet();
    return;
  }
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const id = el.dataset.id;

  try {
    switch (action) {
      case 'toggle-lang':
        state.settings.lang = lang === 'ar' ? 'en' : 'ar';
        lang = state.settings.lang;
        persist();
        render();
        if (sheetRoot.innerHTML) settingsSheet();
        break;
      case 'set-lang':
        state.settings.lang = el.dataset.lang === 'en' ? 'en' : 'ar';
        lang = state.settings.lang;
        persist();
        render();
        settingsSheet();
        break;
      case 'open-settings':
        settingsSheet();
        break;
      case 'add-product':
        productFormSheet(null);
        break;
      case 'open-product':
        productSheet(id);
        break;
      case 'edit-product':
        productFormSheet(id);
        break;
      case 'open-sell':
        sellSheet(id);
        break;
      case 'open-stock-in':
        stockInSheet(id);
        break;
      case 'open-adjust':
        adjustSheet(id);
        break;
      case 'qty-step': {
        const input = document.getElementById('sellQty');
        if (!input) break;
        const step = Number(el.dataset.step) || 0;
        input.value = String(Math.max(0, (Number(input.value) || 0) + step));
        updateSellTotal();
        break;
      }
      case 'filter-category':
        ui.category = el.dataset.category;
        render();
        break;
      case 'filter-move':
        ui.moveFilter = el.dataset.type;
        render();
        break;
      case 'archive-product': {
        const product = state.products.find((item) => item.id === id);
        if (!product) break;
        if (!window.confirm(`${t('product.archive')}: ${product.name}?`)) break;
        commit(archiveProduct(state, id).state, t('toast.saved'));
        break;
      }
      case 'restore-product':
        commit(restoreProduct(state, id).state, t('toast.saved'));
        break;
      case 'save-shop-name': {
        const input = document.getElementById('s-shop');
        const name = ((input && input.value) || '').trim().slice(0, 80);
        if (!name) break;
        state.settings.shopName = name;
        persist();
        render();
        toast(t('settings.nameSaved'));
        break;
      }
      case 'backup':
        download(`phone-shop-backup-${stamp()}.json`, exportJSON(state), 'application/json');
        toast(t('settings.backupDone'));
        break;
      case 'csv':
        download(`phone-shop-products-${stamp()}.csv`, productsCSV(state), 'text/csv;charset=utf-8');
        toast(t('settings.csvDone'));
        break;
      case 'pick-restore': {
        const input = document.getElementById('restoreInput');
        if (input) input.click();
        break;
      }
      case 'clear-data': {
        if (!window.confirm(t('settings.clearConfirm'))) break;
        const fresh = emptyState();
        fresh.settings = { ...state.settings };
        commit(fresh, t('settings.clearDone'));
        break;
      }
      default:
        break;
    }
  } catch (error) {
    toast(error.message || t('common.error'), true);
  }
});

document.addEventListener('change', (event) => {
  if (event.target.id === 'sortSelect') {
    ui.sort = event.target.value;
    const holder = document.getElementById('productList');
    if (holder) holder.innerHTML = productListHtml();
    return;
  }
  if (event.target.id === 'restoreInput') {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    file.text().then((text) => {
      let next;
      try {
        next = importJSON(text);
      } catch (error) {
        toast(error.message || t('settings.badFile'), true);
        return;
      }
      if (!window.confirm(t('settings.restoreConfirm'))) return;
      next.settings.lang = state.settings.lang;
      commit(next, t('settings.restoreDone'));
    }).catch(() => toast(t('settings.badFile'), true));
  }
});

document.addEventListener('input', (event) => {
  const target = event.target;
  if (target.id === 'productSearch') {
    ui.query = target.value;
    const holder = document.getElementById('productList');
    if (holder) holder.innerHTML = productListHtml();
    return;
  }
  if (target.id === 'sellSearch') {
    ui.query = target.value;
    const holder = document.getElementById('sellList');
    if (holder) holder.innerHTML = sellListHtml(searchProducts(state, { query: ui.query, category: ui.category, sort: 'name' }));
    return;
  }
  if (target.id === 'sellQty' || target.id === 'sellPrice') updateSellTotal();
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  const kind = form.dataset.form;
  if (!kind) return;
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  const productId = form.dataset.productId;
  try {
    if (kind === 'product') {
      if (ui.editingId) commit(updateProduct(state, ui.editingId, data).state, t('toast.saved'));
      else commit(addProduct(state, data).state, t('toast.saved'));
      return;
    }
    if (kind === 'sell') {
      const product = state.products.find((item) => item.id === productId);
      const result = sell(state, { productId, qty: data.qty, unitPrice: data.unitPrice });
      commit(result.state, t('sell.done', { name: product ? product.name : '' }));
      return;
    }
    if (kind === 'stock-in') {
      const result = stockIn(state, { productId, qty: data.qty, unitCost: data.unitCost, note: data.note });
      commit(result.state, t('stock.done', { n: result.movement.delta }));
      return;
    }
    if (kind === 'adjust') {
      commit(adjustStock(state, { productId, qty: data.qty, note: data.note }).state, t('adjust.done'));
    }
  } catch (error) {
    sheetError(error.message || t('common.error'));
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeSheet();
});

/* ---------------- boot ---------------- */

async function boot() {
  const stored = await loadState();
  if (stored && Array.isArray(stored.products)) {
    state = stored;
    state.settings = { shopName: 'محل الموبايلات', lang: 'ar', currency: 'ج.م', ...(stored.settings || {}) };
    state.movements = Array.isArray(stored.movements) ? stored.movements : [];
    state.sales = Array.isArray(stored.sales) ? stored.sales : [];
  }
  lang = state.settings.lang === 'en' ? 'en' : 'ar';
  render();
  requestPersistence();
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('sw.js');
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) toast(t('toast.updated'));
        });
      });
    } catch (error) {
      console.warn('Service worker registration failed', error);
    }
  }
  window.addEventListener('scroll', () => {
    const bar = document.querySelector('.topbar');
    if (bar) bar.classList.toggle('scrolled', window.scrollY > 4);
  }, { passive: true });
}

boot();
