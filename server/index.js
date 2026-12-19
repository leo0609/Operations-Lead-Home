import express from 'express';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const app = express();
const port = Number(process.env.PORT || 3001);
const dataPath = fileURLToPath(new URL('../data/service-usage.json', import.meta.url));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.get('/api/usage', async (req, res, next) => {
  try {
    const records = JSON.parse(await readFile(dataPath, 'utf8'));
    const services = [...new Set(records.map((record) => record.service))].sort();
    const dates = [...new Set(records.map((record) => record.date))].sort();
    const pairCounts = new Map();
    records.forEach(({ date, service }) => {
      const key = `${date}|${service}`;
      pairCounts.set(key, (pairCounts.get(key) || 0) + 1);
    });
    const duplicatePairs = [...pairCounts.values()].filter((count) => count > 1).length;
    const missingPairs = dates.reduce((count, date) => count + services.filter((service) => !pairCounts.has(`${date}|${service}`)).length, 0);
    const negativeCostRows = records.filter((record) => record.cost_usd < 0).length;
    const selected = typeof req.query.service === 'string' ? req.query.service : '';
    if (selected && !services.includes(selected)) {
      return res.status(400).json({ error: 'Unknown service', services });
    }

    res.set('Cache-Control', 'no-store');
    return res.json({
      records: selected ? records.filter((record) => record.service === selected) : records,
      services,
      range: {
        start: dates[0] ?? '',
        end: dates.at(-1) ?? '',
      },
      quality: { duplicatePairs, missingPairs, negativeCostRows },
      source: 'service-usage.json',
    });
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Could not load usage data' });
});

if (process.env.NODE_ENV === 'production') {
  const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
  app.use(express.static(webRoot));
  app.get('/{*path}', (_req, res) => res.sendFile(path.join(webRoot, 'index.html')));
}

app.listen(port, () => console.log(`Usage API ready at http://localhost:${port}`));
