# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a Node.js and Express POS, Khata credit ledger, and GST invoicing app. `server.js` serves the browser UI from `public/`, mounts the API routers in `routes/`, and serves printable invoices at `/orders/:id/invoice`. Keep HTTP handling in routes and put business logic in `lib/`. Browser JavaScript lives in `public/js/app.js` and styles in `public/css/style.css`. `config.js` holds shop settings, GST slabs, and coupon rules. `data/db.json` is the writable store for stock, orders, customers, settlements, and audit entries.

## Development Commands

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` runs `node server.js`. Open `http://localhost:3000` unless `PORT` is set.
- `npm test` is a placeholder that exits with an error. The repository has no build step or automated test suite.

## Coding Style & Naming

Use two-space indentation, single quotes, and semicolons in JavaScript. Follow the surrounding CommonJS style with `require()` and `exports`. Use camelCase for functions and variables, such as `computeTotals()`, and lowercase filenames, such as `pricing.js`. Reuse existing helpers and keep formatting changes local. No linter or formatter is configured.

## Testing Changes

There is no configured test framework, test naming convention, or coverage threshold. Validate changes through the affected UI or API and record the inputs and expected results. For pricing changes, compare the cart preview, saved order totals, and printable invoice. Include mixed GST slabs and a capped coupon when relevant. Use a disposable checkout for order and settlement checks because those actions rewrite `data/db.json`.

## Commits & Pull Requests

Git history uses short, lowercase subjects that describe the change, such as `support hsn gst slabs and coupon maxDiscount caps`. Keep commits focused. In a PR, describe the behavior change, list verification steps, link the issue when available, and attach screenshots for visible UI or invoice changes. Call out changes to stored data or historical invoice figures.
