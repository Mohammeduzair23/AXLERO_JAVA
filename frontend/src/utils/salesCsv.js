import { detectDelimiter, parseCsv } from './csv.js';
import { formatNumber } from './format.js';

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_ROWS = 50000;
/** The backend accepts at most 1000 records per request. */
export const BATCH_SIZE = 1000;

const REQUIRED = ['region', 'product', 'amount', 'quantity', 'saleDate'];
const DISPLAY_NAMES = { region: 'region', product: 'product', amount: 'amount', quantity: 'quantity', saleDate: 'sale_date' };
// Header names are compared after lower-casing and removing spaces, underscores and hyphens.
const ALIASES = {
  region: ['region'],
  product: ['product'],
  amount: ['amount', 'revenue', 'sales'],
  quantity: ['quantity', 'qty', 'units'],
  saleDate: ['saledate', 'date'],
};

const normalizeHeader = (header) => header.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/[\s_-]+/g, '');
const show = (value) => (value.length > 30 ? `${value.slice(0, 30)}…` : value);

function parseAmount(raw) {
  let value = raw.trim().replace(/^[₹$€£]\s*/, '').replace(/\s/g, '');
  if (value === '') return { error: 'Amount is empty.' };
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(value)) value = value.replace(/,/g, ''); // 1,250.50
  if (value.startsWith('-')) return { error: 'Amount cannot be negative.' };
  if (!/^\d+(\.\d+)?$/.test(value)) {
    return { error: `Amount “${show(raw.trim())}” is not a valid number. Use a value like 1250.50.` };
  }
  const [whole, fraction = ''] = value.split('.');
  if (fraction.length > 2) return { error: 'Amount has more than 2 decimal places.' };
  if (whole.length > 13) return { error: 'Amount is too large (at most 13 digits before the decimal point).' };
  return { value: Number(value) };
}

function parseQuantity(raw) {
  let value = raw.trim();
  if (value === '') return { error: 'Quantity is empty.' };
  if (/^\d{1,3}(,\d{3})+$/.test(value)) value = value.replace(/,/g, '');
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    return { error: `Quantity “${show(raw.trim())}” must be a whole number of 1 or more.` };
  }
  if (Number(value) > 2147483647) return { error: 'Quantity is too large.' };
  return { value: Number(value) };
}

function isRealDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

// Only ISO dates are accepted: "05/03/2026" could mean 5 March or 3 May, and guessing would silently corrupt data.
function parseDate(raw) {
  const value = raw.trim();
  if (value === '') return { error: 'Date is empty.' };
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return { error: `Date “${show(value)}” must be written as YYYY-MM-DD, like 2026-03-05.` };
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (year < 1900 || year > 2100) return { error: 'Date year must be between 1900 and 2100.' };
  if (!isRealDate(year, month, day)) return { error: `Date “${value}” does not exist.` };
  return { value };
}

function validateRow(cells) {
  const region = cells.region.trim();
  if (region === '') return { error: 'Region is empty.' };
  if (region.length > 50) return { error: 'Region is longer than 50 characters.' };
  const product = cells.product.trim();
  if (product === '') return { error: 'Product is empty.' };
  if (product.length > 100) return { error: 'Product is longer than 100 characters.' };

  const amount = parseAmount(cells.amount);
  if (amount.error) return amount;
  const quantity = parseQuantity(cells.quantity);
  if (quantity.error) return quantity;
  const saleDate = parseDate(cells.saleDate);
  if (saleDate.error) return saleDate;

  return { record: { region, product, amount: amount.value, quantity: quantity.value, saleDate: saleDate.value } };
}

/**
 * Reads CSV text into sales records.
 * Returns { fatal } when the file cannot be used at all, otherwise
 * { records, problems: [{ row, message }], totalRows, warning? }. Row 1 is the header row.
 */
export function parseSalesCsv(text) {
  const firstLine = text.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] ?? '';
  let rows;
  try {
    rows = parseCsv(text, detectDelimiter(firstLine));
  } catch (error) {
    return { fatal: error.message };
  }
  if (rows.length === 0 || rows[0].every((cell) => cell.trim() === '')) return { fatal: 'The file is empty.' };

  const header = rows[0].map(normalizeHeader);
  const index = {};
  for (const [field, names] of Object.entries(ALIASES)) {
    const position = header.findIndex((name) => names.includes(name));
    if (position >= 0) index[field] = position;
  }
  const missing = REQUIRED.filter((field) => !(field in index));
  if (missing.length > 0) {
    const found = rows[0].map((cell) => cell.trim()).filter(Boolean).join(', ');
    return {
      fatal: `Missing column${missing.length > 1 ? 's' : ''}: ${missing.map((m) => DISPLAY_NAMES[m]).join(', ')}. Found: ${found}.`,
    };
  }
  if (rows.length - 1 > MAX_ROWS) {
    return { fatal: `This file has more than ${formatNumber(MAX_ROWS)} rows. Split it into smaller files.` };
  }

  const records = [];
  const problems = [];
  let totalRows = 0;
  for (let i = 1; i < rows.length; i += 1) {
    const cells = rows[i];
    if (cells.every((cell) => cell.trim() === '')) continue; // blank line
    totalRows += 1;
    const pick = (field) => cells[index[field]] ?? '';
    const result = validateRow({
      region: pick('region'),
      product: pick('product'),
      amount: pick('amount'),
      quantity: pick('quantity'),
      saleDate: pick('saleDate'),
    });
    if (result.error) problems.push({ row: i + 1, message: result.error });
    else records.push(result.record);
  }

  const parsed = { records, problems, totalRows };
  if (text.includes('\uFFFD')) {
    parsed.warning =
      'Some characters could not be read. If names look garbled, save the file as “CSV UTF-8” and upload it again.';
  }
  return parsed;
}

export function buildTemplateCsv() {
  return ['region,product,amount,quantity,sale_date', 'North,Widget,1250.50,3,2026-03-05', 'South,Gadget,89.99,12,2026-03-06', ''].join('\n');
}

// ---- sample data ----
const REGIONS = [['North', 1.0], ['South', 1.15], ['East', 0.9], ['West', 1.05]];
const PRODUCTS = [['Widget', 120], ['Gadget', 75], ['Gizmo', 210], ['Sprocket', 45], ['Doohickey', 160]];

function mulberry32(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (n) => String(n).padStart(2, '0');
const isoDate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** 400 plausible sales over the last 12 months. The same numbers every time, dated relative to today. */
export function generateSampleSales(today = new Date(), count = 400) {
  const random = mulberry32(2026);
  const records = [];
  for (let i = 0; i < count; i += 1) {
    const [product, price] = PRODUCTS[Math.floor(random() * PRODUCTS.length)];
    const [region, factor] = REGIONS[Math.floor(random() * REGIONS.length)];
    const quantity = 1 + Math.floor(random() * 12);
    const amount = Math.round(price * quantity * factor * (0.9 + random() * 0.25) * 100) / 100;
    const daysAgo = Math.floor(random() * 365);
    const saleDate = isoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo));
    records.push({ region, product, amount, quantity, saleDate });
  }
  return records.sort((a, b) => a.saleDate.localeCompare(b.saleDate));
}