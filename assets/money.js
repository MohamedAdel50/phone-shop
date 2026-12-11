// Money helpers for the phone shop app.
// Every amount in this app is an integer number of piastres (1 EGP = 100 piastres),
// so arithmetic never drifts the way floating point pounds do.

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function toLatinDigits(value) {
  return String(value).replace(/[٠-٩۰-۹]/g, (d) => {
    const ar = AR_DIGITS.indexOf(d);
    if (ar >= 0) return String(ar);
    return String(FA_DIGITS.indexOf(d));
  });
}

/**
 * Turn what a shopkeeper typed into piastres.
 * Accepts "12", "12.5", "12.50", "1,234.50", Arabic-Indic digits, and a
 * trailing currency word (ج.م / جنيه / EGP / LE). Throws on anything else.
 */
export function parseAmount(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('مبلغ غير صالح');
    return Math.round(value * 100);
  }
  if (typeof value !== 'string') throw new Error('مبلغ غير صالح');
  let s = toLatinDigits(value).trim();
  s = s.replace(/ج\.?\s?م/g, ' ').replace(/جنيه/g, ' ').replace(/EGP|LE/gi, ' ');
  s = s.replace(/[,\u066C\u00A0\s]/g, '');
  const match = /^(-?)(\d*)(?:\.(\d*))?$/.exec(s);
  if (!match || (match[2] === '' && (match[3] ?? '') === '')) {
    throw new Error('مبلغ غير صالح');
  }
  const sign = match[1] === '-' ? -1 : 1;
  const pounds = match[2] === '' ? 0 : Number(match[2]);
  // Round the third decimal by hand: going through Number() first would turn
  // 1.005 into 100.49999999999999 piastres and round it down.
  const frac = (match[3] ?? '').padEnd(3, '0');
  let piastres = pounds * 100 + Number(frac.slice(0, 2));
  if (Number(frac[2]) >= 5) piastres += 1;
  return sign * piastres;
}

/** Piastres to a grouped string with exactly two decimals: 123450 -> "1,234.50" */
export function formatAmount(piastres) {
  if (!Number.isFinite(piastres)) throw new Error('مبلغ غير صالح');
  const negative = piastres < 0;
  const abs = Math.abs(Math.round(piastres));
  const pounds = Math.floor(abs / 100);
  const cents = abs % 100;
  const grouped = String(pounds).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}${grouped}.${String(cents).padStart(2, '0')}`;
}

/** "1,234.50 ج.م" */
export function formatEGP(piastres, currency = 'ج.م') {
  return `${formatAmount(piastres)} ${currency}`;
}

/** Exact price times quantity, in piastres. */
export function lineTotal(unitPrice, qty) {
  if (!Number.isInteger(unitPrice) || !Number.isInteger(qty)) {
    throw new Error('سعر أو كمية غير صالحة');
  }
  return unitPrice * qty;
}

export function sumAmounts(values) {
  return values.reduce((total, v) => total + v, 0);
}
