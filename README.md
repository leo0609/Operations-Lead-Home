# Signal · Operations overview

A small React dashboard backed by a Node.js API. The API reads `data/service-usage.json`; the page requests the data from `/api/usage` and lets you filter it by service.

## Run both parts with one command

Install Node.js 20 or newer, then open a terminal in the `Lead Operations Home` folder (the folder containing `package.json`) and run:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). `npm run dev` starts the API on port 3001 and the React development server together. Stop both with Ctrl+C.

Run the component interaction tests with `npm test`. They use mocked API responses and check initial rendering and service filtering. Use `npm run test:watch` to keep the tests running while you edit.

## What the API does

The server in `server/index.js` reads the JSON file and returns it as JSON. React uses the response to draw the dashboard. The Vite development server forwards `/api` requests to Node, so the browser can use one local site address.

- `GET /api/health` returns `{ "status": "ok" }`.
- `GET /api/usage` returns all records, service names, the date range, and basic source-data quality counts.
- `GET /api/usage?service=search` returns records for one service. Unknown service names return HTTP 400.

For a production build, run `npm run build`, then set `NODE_ENV=production` and run `npm start`. In PowerShell, use `$env:NODE_ENV="production"; npm start`. The server serves the built React page and API from port 3001.

## Project layout

```text
data/service-usage.json  Input usage data
server/index.js          Node/Express API
src/App.jsx               React dashboard
src/main.jsx              Browser entry point
src/styles.css            Responsive dashboard styles
index.html                Vite HTML shell
vite.config.js            React plugin and local API proxy
```

The review count uses a practical dashboard threshold of p95 latency at or above 500 ms or error rate at or above 0.5%. The 30-day spend figure sums all input rows, and the run rate multiplies average daily spend by 30. Duplicate source rows are retained and called out on the page; review the source before treating its totals as reconciled billing.
