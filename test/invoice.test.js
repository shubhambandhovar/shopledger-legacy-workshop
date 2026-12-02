var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

var cases = [
  {
    name: 'CURRENT BEHAVIOUR: #1001 uses the 5% and 12% checkout GST slabs on the invoice',
    order: {
      id: 1001,
      coupon: '',
      // HSN-only lines have no explicit gstRate, so their slabs come from the HSN.
      items: [
        { name: 'Rice', price: 320, qty: 1, hsn: '1006' },
        { name: 'Butter', price: 260, qty: 1, hsn: '0405' }
      ]
    },
    invoiceTotals: { subtotal: 580, discount: 0, tax: 47.20, cgst: 23.60, sgst: 23.60, total: 627.20 },
    invoiceRows: [
      { gstPercent: 5, line: 320, lineTax: 16.00 },
      { gstPercent: 12, line: 260, lineTax: 31.20 }
    ],
    checkoutTotals: { subtotal: 580, discount: 0, taxable: 580, tax: 47.20, cgst: 23.60, sgst: 23.60, total: 627.20 },
    checkoutRates: [5, 12]
  },
  {
    name: 'CURRENT BEHAVIOUR: #1002 applies SAVE10 before GST on the invoice',
    order: {
      id: 1002,
      coupon: 'SAVE10',
      items: [
        { name: 'Rice', price: 640, qty: 1, hsn: '1006' },
        { name: 'Sunflower oil', price: 190, qty: 2, hsn: '1512' }
      ]
    },
    invoiceTotals: { subtotal: 1020, discount: 102, tax: 45.90, cgst: 22.95, sgst: 22.95, total: 963.90 },
    invoiceRows: [
      { gstPercent: 5, line: 640, lineTax: 28.80 },
      { gstPercent: 5, line: 380, lineTax: 17.10 }
    ],
    checkoutTotals: { subtotal: 1020, discount: 102, taxable: 918, tax: 45.90, cgst: 22.95, sgst: 22.95, total: 963.90 },
    checkoutRates: [5, 5]
  },
  {
    name: 'CURRENT BEHAVIOUR: #1004 applies the SAVE10 cap before GST on the invoice',
    order: {
      id: 1004,
      coupon: 'SAVE10',
      items: [
        { name: 'Rice', price: 640, qty: 2, hsn: '1006' },
        { name: 'Ghee', price: 480, qty: 2, hsn: '0405' }
      ]
    },
    invoiceTotals: { subtotal: 2240, discount: 150, tax: 167.20, cgst: 83.60, sgst: 83.60, total: 2257.20 },
    invoiceRows: [
      { gstPercent: 5, line: 1280, lineTax: 59.71 },
      { gstPercent: 12, line: 960, lineTax: 107.49 }
    ],
    checkoutTotals: { subtotal: 2240, discount: 150, taxable: 2090, tax: 167.20, cgst: 83.60, sgst: 83.60, total: 2257.20 },
    checkoutRates: [5, 12]
  },
  {
    name: 'CURRENT BEHAVIOUR: #1008 matches checkout for an all-18% cart without a coupon',
    order: {
      id: 1008,
      coupon: '',
      items: [
        { name: 'Tea', price: 140, qty: 2, hsn: '0902' },
        { name: 'Coffee', price: 275, qty: 1, hsn: '0901', gstRate: 18 }
      ]
    },
    invoiceTotals: { subtotal: 555, discount: 0, tax: 99.90, cgst: 49.95, sgst: 49.95, total: 654.90 },
    invoiceRows: [
      { gstPercent: 18, line: 280, lineTax: 50.40 },
      { gstPercent: 18, line: 275, lineTax: 49.50 }
    ],
    checkoutTotals: { subtotal: 555, discount: 0, taxable: 555, tax: 99.90, cgst: 49.95, sgst: 49.95, total: 654.90 },
    checkoutRates: [18, 18]
  }
];

cases.forEach(function (fixture) {
  test(fixture.name, function () {
    var order = fixture.order;
    var { rows, ...invoiceTotals } = invoice.computeInvoiceFigures(order);
    var { lines, ...checkoutTotals } = pricing.computeTotals(order.items, order.coupon);

    assert.deepStrictEqual(invoiceTotals, fixture.invoiceTotals, 'Invoice totals and GST split');
    assert.deepStrictEqual(rows.map(function (row) {
      return { gstPercent: row.gstPercent, line: row.line, lineTax: row.lineTax };
    }), fixture.invoiceRows, 'Invoice line amounts, rates, and GST');
    assert.deepStrictEqual(checkoutTotals, fixture.checkoutTotals, 'Checkout totals and GST split');
    assert.deepStrictEqual(lines.map(function (line) {
      return line.gstPercent;
    }), fixture.checkoutRates, 'Checkout line rates');
  });
});

test('invoice matches checkout for mixed GST slabs with capped SAVE10', function () {
  var order = {
    id: 2001,
    total: 2361.70,
    coupon: 'SAVE10',
    items: [
      { name: 'Rice', price: 640, qty: 1, hsn: '1006' },
      { name: 'Ghee', price: 480, qty: 1, hsn: '0405' },
      { name: 'Tea', price: 140, qty: 8, hsn: '0902' }
    ]
  };
  var checkout = pricing.computeTotals(order.items, order.coupon);
  var figures = invoice.computeInvoiceFigures(order);

  assert.strictEqual(checkout.discount, 150);
  assert.strictEqual(checkout.total, order.total);
  assert.strictEqual(figures.total, order.total, 'Invoice total must match the amount billed');
  assert.strictEqual(figures.subtotal, checkout.subtotal);
  assert.strictEqual(figures.discount, checkout.discount);
  assert.strictEqual(figures.tax, checkout.tax);
  assert.strictEqual(figures.cgst, checkout.cgst);
  assert.strictEqual(figures.sgst, checkout.sgst);
  assert.deepStrictEqual(figures.rows.map(function (row) {
    return [row.gstPercent, row.taxable, row.lineTax];
  }), [[5, 597.14, 29.86], [12, 447.86, 53.74], [18, 1045, 188.10]]);

  order.total = checkout.total;
  var html = invoice.render(order);
  assert.match(html, />5%<\/td><td[^>]*>₹597\.14<\/td><td[^>]*>₹29\.86<\/td>/);
  assert.match(html, /Invoice Total<\/td><td[^>]*>₹2361\.70<\/td>/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
