import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';

const allServices = {
  records: [
    { date: '2026-10-29', service: 'auth-api', region: 'ap-south-1', requests: 1000, errors: 2, p95_ms: 90, cost_usd: 10 },
    { date: '2026-10-30', service: 'auth-api', region: 'ap-south-1', requests: 1200, errors: 3, p95_ms: 95, cost_usd: 12 },
    { date: '2026-10-30', service: 'search', region: 'ap-southeast-1', requests: 2000, errors: 20, p95_ms: 700, cost_usd: 20 },
  ],
  services: ['auth-api', 'search'],
  quality: { duplicatePairs: 0, missingPairs: 0, negativeCostRows: 0 },
};

const searchOnly = { ...allServices, records: allServices.records.filter((row) => row.service === 'search') };

function mockUsageApi() {
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    const payload = String(url).includes('service=search') ? searchOnly : allServices;
    return { ok: true, json: async () => payload };
  }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('operations overview', () => {
  it('loads and shows service usage from the API', async () => {
    mockUsageApi();
    render(<App />);

    expect(await screen.findByRole('row', { name: /auth-api/ })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /search/ })).toBeInTheDocument();
    expect(screen.getByText('SERVICES TO REVIEW')).toBeInTheDocument();
  });

  it('filters the table and requests data for the selected service', async () => {
    mockUsageApi();
    const user = userEvent.setup();
    render(<App />);

    const table = screen.getByRole('table');
    await screen.findByRole('row', { name: /auth-api/ });
    await user.selectOptions(screen.getByRole('combobox', { name: /service/i }), 'search');

    expect(await within(table).findByRole('row', { name: /search/ })).toBeInTheDocument();
    expect(within(table).queryByRole('row', { name: /auth-api/ })).not.toBeInTheDocument();
    expect(fetch).toHaveBeenLastCalledWith('/api/usage?service=search');
  });
});
