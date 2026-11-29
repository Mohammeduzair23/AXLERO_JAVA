import test from 'node:test';
import assert from 'node:assert/strict';
import { BATCH_SIZE, buildTemplateCsv, generateSampleSales, MAX_ROWS, parseSalesCsv } from './salesCsv.js';
import { chunk } from './chunk.js';

const HEADER = 'region,product,amount,quantity,sale_date';

test('a valid file becomes records', () => {
  const result = parseSalesCsv(`${HEADER}\nNorth,Widget,1250.50,3,2026-03-05\nSouth, Gadget ,89.99,12,2026-03-06\n`);
  assert.equal(result.problems.length, 0);
  assert.deepEqual(result.records[0], { region: 'North', product: 'Widget', amount: 1250.5, quantity: 3, saleDate: '2026-03-05' });
  assert.equal(result.records[1].product, 'Gadget'); // trimmed
});

test('header names are flexible and order does not matter', () => {
  const result = parseSalesCsv('Date;Units;Revenue;Product;REGION\n2026-01-02;4;100;Widget;East');
  assert.deepEqual(result.records[0], { region: 'East', product: 'Widget', amount: 100, quantity: 4, saleDate: '2026-01-02' });
});

test('missing columns are reported by name', () => {
  const result = parseSalesCsv('region,product,amount\nNorth,Widget,10');
  assert.match(result.fatal, /Missing columns: quantity, sale_date/);
  assert.match(result.fatal, /Found: region, product, amount/);
});

test('empty and header-only files', () => {
  assert.equal(parseSalesCsv('').fatal, 'The file is empty.');
  const headerOnly = parseSalesCsv(`${HEADER}\n`);
  assert.equal(headerOnly.totalRows, 0);
  assert.equal(headerOnly.records.length, 0);
});

test('bad rows are skipped, reported with their row number, and good rows kept', () => {
  const result = parseSalesCsv([
    HEADER,
    'North,Widget,100,2,2026-01-10', // row 2 ok
    ',Widget,100,2,2026-01-10', // row 3 region empty
    'North,Widget,abc,2,2026-01-10', // row 4 amount
    'North,Widget,-5,2,2026-01-10', // row 5 negative
    'North,Widget,10.999,2,2026-01-10', // row 6 decimals
    'North,Widget,10,0,2026-01-10', // row 7 quantity
    'North,Widget,10,2.5,2026-01-10', // row 8 quantity
    'North,Widget,10,2,05/03/2026', // row 9 date format
    'North,Widget,10,2,2026-02-30', // row 10 impossible date
    '', // blank line is ignored, not a problem
    'South,Gadget,20,1,2026-01-11', // row 12 ok
  ].join('\n'));
  assert.equal(result.records.length, 2);
  assert.equal(result.totalRows, 10);
  assert.deepEqual(result.problems.map((p) => p.row), [3, 4, 5, 6, 7, 8, 9, 10]);
  assert.match(result.problems[0].message, /Region is empty/);
  assert.match(result.problems[2].message, /negative/);
  assert.match(result.problems[3].message, /2 decimal/);
  assert.match(result.problems[6].message, /YYYY-MM-DD/);
  assert.match(result.problems[7].message, /does not exist/);
});

test('amounts: thousands separators and currency symbols are understood, ambiguous forms are not', () => {
  const ok = (amount) => parseSalesCsv(`${HEADER}\nN,W,"${amount}",1,2026-01-01`);
  assert.equal(ok('1,250.50').records[0].amount, 1250.5);
  assert.equal(ok('₹ 1,200').records[0].amount, 1200);
  assert.equal(ok('$99.9').records[0].amount, 99.9);
  assert.equal(ok('1.250,50').records.length, 0); // European format would be misread, so it is rejected
});

test('dates: leap days and year range', () => {
  const run = (date) => parseSalesCsv(`${HEADER}\nN,W,1,1,${date}`).records.length;
  assert.equal(run('2028-02-29'), 1);
  assert.equal(run('2026-02-29'), 0);
  assert.equal(run('1850-01-01'), 0);
});

test('limits match the backend (region 50, product 100)', () => {
  const long = (n) => 'x'.repeat(n);
  assert.equal(parseSalesCsv(`${HEADER}\n${long(50)},W,1,1,2026-01-01`).records.length, 1);
  assert.equal(parseSalesCsv(`${HEADER}\n${long(51)},W,1,1,2026-01-01`).records.length, 0);
  assert.equal(parseSalesCsv(`${HEADER}\nN,${long(101)},1,1,2026-01-01`).records.length, 0);
});

test('too many rows is refused up front', () => {
  const rows = Array.from({ length: MAX_ROWS + 1 }, () => 'N,W,1,1,2026-01-01');
  assert.match(parseSalesCsv([HEADER, ...rows].join('\n')).fatal, /more than/);
});

test('garbled characters trigger a warning, not a failure', () => {
  const result = parseSalesCsv(`${HEADER}\nN\uFFFDrth,W,1,1,2026-01-01`);
  assert.equal(result.records.length, 1);
  assert.match(result.warning, /CSV UTF-8/);
});

test('the template downloads as a valid file', () => {
  const result = parseSalesCsv(buildTemplateCsv());
  assert.equal(result.problems.length, 0);
  assert.equal(result.records.length, 2);
});

test('sample data: 400 rows, all valid for the backend, repeatable, dated relative to today', () => {
  const today = new Date(2026, 10, 29);
  const sample = generateSampleSales(today);
  assert.equal(sample.length, 400);
  assert.deepEqual(generateSampleSales(today), sample); // same every time
  const asCsv = [HEADER, ...sample.map((r) => [r.region, r.product, r.amount, r.quantity, r.saleDate].join(','))].join('\n');
  const reparsed = parseSalesCsv(asCsv);
  assert.equal(reparsed.problems.length, 0, JSON.stringify(reparsed.problems.slice(0, 3)));
  assert.equal(reparsed.records.length, 400);
  assert.ok(sample[0].saleDate >= '2025-11-29' && sample[399].saleDate <= '2026-11-29');
  assert.equal(new Set(sample.map((r) => r.region)).size, 4);
  assert.equal(new Set(sample.map((r) => r.product)).size, 5);
});

test('chunking respects the 1000-record limit', () => {
  const pieces = chunk(Array.from({ length: 2500 }, (_, i) => i), BATCH_SIZE);
  assert.deepEqual(pieces.map((p) => p.length), [1000, 1000, 500]);
  assert.deepEqual(chunk([], BATCH_SIZE), []);
});