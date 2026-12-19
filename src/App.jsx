import { useEffect, useMemo, useState } from 'react';

const number = new Intl.NumberFormat('en-US');
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function Icon({ name, size = 18 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const shapes = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    pulse: <><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
    sliders: <><path d="M4 7h9M17 7h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check: <><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></>,
    alert: <><path d="m10.3 3.8-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4-.1Z"/><path d="M12 9v4m0 4h.01"/></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9A7 7 0 0 1 17.5 6L20 12M4 12l2.5 6A7 7 0 0 0 18.4 15"/></>,
  };
  return <svg {...common}>{shapes[name]}</svg>;
}

function formatDate(value, options = { month: 'short', day: 'numeric' }) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('en-US', options);
}

function Sparkline({ values, color, fill }) {
  const width = 150; const height = 42; const pad = 3;
  const safe = values.map((v) => Number.isFinite(v) ? v : 0);
  const low = Math.min(...safe); const high = Math.max(...safe) || 1;
  const pts = safe.map((value, i) => `${pad + (i * (width - pad * 2)) / Math.max(1, safe.length - 1)},${height - pad - ((value - low) / (high - low || 1)) * (height - pad * 2)}`).join(' ');
  const first = pts.split(' ')[0]?.split(',')[0] || pad;
  const last = pts.split(' ').at(-1)?.split(',')[0] || width - pad;
  return <svg className="sparkline" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
    <polygon points={`${first},${height} ${pts} ${last},${height}`} fill={fill} />
    <polyline points={pts} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx={last} cy={pts.split(' ').at(-1)?.split(',')[1]} r="2.8" fill={color} />
  </svg>;
}

function TrendChart({ rows }) {
  const daily = useMemo(() => {
    const map = new Map();
    rows.forEach((r) => {
      const current = map.get(r.date) || { date: r.date, errors: 0, requests: 0 };
      current.errors += r.errors || 0; current.requests += r.requests || 0; map.set(r.date, current);
    });
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [rows]);
  const max = Math.max(...daily.map((d) => d.errors), 1);
  const width = 760; const height = 206; const left = 42; const right = 12; const top = 14; const bottom = 30;
  const points = daily.map((d, i) => ({ ...d, x: left + (i * (width - left - right)) / Math.max(1, daily.length - 1), y: top + (1 - d.errors / max) * (height - top - bottom) }));
  const path = points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
  const area = `${path} L ${points.at(-1)?.x} ${height - bottom} L ${points[0]?.x} ${height - bottom} Z`;
  const latest = daily.at(-1)?.errors || 0; const prior = daily.at(-2)?.errors || 1; const change = prior ? ((latest - prior) / prior) * 100 : 0;
  const labels = [0, Math.floor((daily.length - 1) / 3), Math.floor(2 * (daily.length - 1) / 3), daily.length - 1].filter((v, i, a) => a.indexOf(v) === i && daily[v]);
  return <section className="panel trend-panel">
    <div className="panel-heading trend-heading"><div><div className="eyebrow">Across all services</div><h2>Error volume</h2><p>Daily errors · {formatDate(daily[0]?.date || '2026-10-01')} – {formatDate(daily.at(-1)?.date || '2026-10-30', { month: 'short', day: 'numeric', year: 'numeric' })}</p></div>
      <div className="trend-latest"><strong>{number.format(latest)}</strong><span className={change > 0 ? 'change-bad' : 'change-good'}>{change > 0 ? '↑' : '↓'} {Math.abs(change).toFixed(0)}% <small>vs yesterday</small></span></div></div>
    <div className="chart-wrap"><svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Daily error volume across the selected services">
      {[0, .5, 1].map((fraction) => { const y = top + fraction * (height - top - bottom); return <g key={fraction}><line x1={left} y1={y} x2={width - right} y2={y} className="grid-line"/><text x={left - 9} y={y + 4} textAnchor="end" className="axis-label">{number.format(Math.round(max * (1 - fraction)))}</text></g>; })}
      <defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#fd856b" stopOpacity=".22"/><stop offset="100%" stopColor="#fd856b" stopOpacity="0"/></linearGradient></defs>
      <path d={area} fill="url(#areaFill)"/><path d={path} fill="none" stroke="#ed745c" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
      {points.map((p, i) => <circle key={p.date} cx={p.x} cy={p.y} r={i === points.length - 1 ? 4 : 0} fill="#ed745c" stroke="white" strokeWidth="2"/>)}
      {labels.map((i) => <text key={i} x={points[i].x} y={height - 7} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} className="axis-label">{formatDate(points[i].date)}</text>)}
    </svg></div>
  </section>;
}

function App() {
  const [payload, setPayload] = useState(null);
  const [service, setService] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [activeSection, setActiveSection] = useState('overview');

  async function loadData(selected = service) {
    setLoading(true); setError('');
    try {
      const query = selected !== 'all' ? `?service=${encodeURIComponent(selected)}` : '';
      const response = await fetch(`/api/usage${query}`);
      if (!response.ok) throw new Error(`API returned ${response.status}`);
      const result = await response.json();
      setPayload(result); setLastUpdated(new Date());
    } catch (err) { setError(err.message || 'Could not reach the usage API.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadData('all'); }, []);
  useEffect(() => { if (payload) loadData(service); }, [service]);
  useEffect(() => {
    const updateActiveSection = () => {
      if (window.scrollY < 2) {
        setActiveSection('overview');
        return;
      }
      const servicesSection = document.getElementById('services');
      if (!servicesSection) return;
      const servicesTop = servicesSection.getBoundingClientRect().top + window.scrollY;
      const readingLine = window.scrollY + Math.min(220, window.innerHeight * 0.35);
      setActiveSection(readingLine >= servicesTop ? 'services' : 'overview');
    };

    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('resize', updateActiveSection);
    updateActiveSection();
    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('resize', updateActiveSection);
    };
  }, []);

  const rows = payload?.records || [];
  const allRows = rows;
  const sortedDates = useMemo(() => [...new Set(allRows.map((r) => r.date))].sort(), [allRows]);
  const latestDate = sortedDates.at(-1);
  const latestRows = allRows.filter((r) => r.date === latestDate);
  const totalErrors = latestRows.reduce((sum, r) => sum + (r.errors || 0), 0);
  const totalRequests = latestRows.reduce((sum, r) => sum + (r.requests || 0), 0);
  const errorRate = totalRequests ? (totalErrors / totalRequests) * 100 : 0;
  const monthCost = allRows.reduce((sum, r) => sum + (r.cost_usd || 0), 0);
  const latestCost = latestRows.reduce((sum, r) => sum + (r.cost_usd || 0), 0);
  const avgDailyCost = sortedDates.length ? monthCost / sortedDates.length : 0;
  const projected = avgDailyCost * 30;
  const servicesLatest = latestRows.map((r) => ({ ...r, rate: r.requests ? (r.errors / r.requests) * 100 : 0 })).sort((a, b) => b.p95_ms - a.p95_ms);
  const highLatency = servicesLatest.filter((r) => r.p95_ms >= 500).length;
  const attentionCount = servicesLatest.filter((r) => r.p95_ms >= 500 || r.rate >= .5).length;
  const errorTrend = useMemo(() => sortedDates.map((date) => allRows.filter((r) => r.date === date).reduce((sum, r) => sum + r.errors, 0)), [allRows, sortedDates]);
  const costTrend = useMemo(() => sortedDates.map((date) => allRows.filter((r) => r.date === date).reduce((sum, r) => sum + r.cost_usd, 0)), [allRows, sortedDates]);
  const health = (row) => row.p95_ms >= 500 || row.rate >= .5 ? 'Watch' : 'Healthy';

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#overview" aria-label="Signal home"><span className="brand-mark"><Icon name="pulse" size={21}/></span><span>signal<span className="brand-dot">.</span></span></a>
      <div className="workspace-switch"><span className="workspace-icon">N</span><div className="workspace-copy"><label className="sr-only" htmlFor="workspace-select">Workspace</label><select id="workspace-select" className="workspace-select" defaultValue="northstar"><option value="northstar">Northstar</option></select><small>Operations</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <nav aria-label="Workspace sections"><a className={`nav-item ${activeSection === 'overview' ? 'active' : ''}`} aria-current={activeSection === 'overview' ? 'page' : undefined} href="#overview" onClick={() => setActiveSection('overview')}><Icon name="grid"/><span>Overview</span></a><a className={`nav-item ${activeSection === 'services' ? 'active' : ''}`} aria-current={activeSection === 'services' ? 'page' : undefined} href="#services" onClick={() => setActiveSection('services')}><Icon name="pulse"/><span>Services</span><span className="nav-count">08</span></a></nav>
      <div className="sidebar-bottom"><div className="team-card"><span className="team-avatar">OL</span><span><strong>Operations lead</strong><small>Daily briefing</small></span><span className="dots">···</span></div><div className="sidebar-version">SIGNAL PLATFORM <span>v1.0</span></div></div>
    </aside>

    <main className="main-content" id="overview">
      <header className="topbar"><div className="breadcrumbs">Workspace <span>/</span> <strong>Overview</strong></div><div className="top-actions"><span className="live-indicator"><i/> Data connected</span><span className="top-divider"/><button className="icon-button" aria-label="Refresh data" title="Refresh data" onClick={() => loadData()}><Icon name="refresh"/></button><div className="user-avatar">OL</div></div></header>
      <div className="page-wrap">
        <section className="page-heading"><div><div className="date-kicker"><span className="date-dot"/> MORNING BRIEFING <span className="kicker-divider">·</span> {latestDate ? formatDate(latestDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase() : 'LAST 30 DAYS'}</div><h1>Good morning<span className="heading-period">.</span></h1><p className="subtitle">Here’s what needs your attention across the stack.</p></div>
          <div className="header-controls"><div className="filter-control"><label className="filter-label" htmlFor="service-filter">SERVICE</label><div className="select-wrap"><Icon name="sliders" size={16}/><select id="service-filter" value={service} onChange={(e) => setService(e.target.value)}><option value="all">All services</option>{(payload?.services || []).map((name) => <option key={name} value={name}>{name}</option>)}</select></div></div><span className="range-pill"><Icon name="clock" size={14}/> 30 days</span></div>
        </section>

        {error && <div className="error-banner"><Icon name="alert"/> <span>Couldn’t load the latest data. {error} <button onClick={() => loadData()}>Try again</button></span></div>}
        <section className="metrics-grid" aria-label="Key metrics">
          <article className="metric-card"><div className="metric-top"><span className="metric-label">ERROR RATE</span><span className={`metric-icon ${errorRate > .5 ? 'icon-rose' : 'icon-green'}`}><Icon name="pulse" size={17}/></span></div><div className="metric-value">{errorRate.toFixed(2)}<span className="unit">%</span></div><div className="metric-bottom"><span className={errorRate > .5 ? 'change-bad' : 'change-good'}>{number.format(totalErrors)} errors</span><span className="metric-note">on latest day</span></div><Sparkline values={errorTrend} color="#e87560" fill="#fce7e2"/></article>
          <article className="metric-card"><div className="metric-top"><span className="metric-label">MONTH-TO-DATE SPEND</span><span className="metric-icon icon-blue"><span className="dollar-sign">$</span></span></div><div className="metric-value">{money.format(monthCost)}</div><div className="metric-bottom"><span className="change-neutral">{money.format(projected)}</span><span className="metric-note">30-day run rate</span></div><Sparkline values={costTrend} color="#6687d6" fill="#e6edfc"/></article>
          <article className="metric-card"><div className="metric-top"><span className="metric-label">SERVICES TO REVIEW</span><span className={`metric-icon ${attentionCount ? 'icon-amber' : 'icon-green'}`}><Icon name={attentionCount ? 'alert' : 'check'} size={17}/></span></div><div className="metric-value">{attentionCount}<span className="value-of">/ {latestRows.length}</span></div><div className="metric-bottom"><span className={highLatency ? 'change-bad' : 'change-good'}>{highLatency} high latency</span><span className="metric-note">p95 above 500 ms</span></div><div className="review-dots">{servicesLatest.slice(0, 8).map((r) => <i key={r.service} title={`${r.service}: ${health(r)}`} className={health(r) === 'Watch' ? 'dot-watch' : 'dot-ok'}/>)}</div></article>
        </section>

        {payload?.quality && (payload.quality.duplicatePairs || payload.quality.missingPairs || payload.quality.negativeCostRows) ? <div className="quality-note"><Icon name="alert" size={15}/><span><strong>Check source data</strong>{payload.quality.duplicatePairs ? ` ${payload.quality.duplicatePairs} duplicated service-day${payload.quality.duplicatePairs === 1 ? '' : 's'} ·` : ''}{payload.quality.missingPairs ? ` ${payload.quality.missingPairs} missing service-day${payload.quality.missingPairs === 1 ? '' : 's'} ·` : ''}{payload.quality.negativeCostRows ? ` ${payload.quality.negativeCostRows} negative-cost entr${payload.quality.negativeCostRows === 1 ? 'y' : 'ies'}` : ''}. Spend totals include all source rows.</span></div> : null}

        <section className="content-grid"><TrendChart rows={rows}/><aside className="panel snapshot-panel"><div className="panel-heading"><div><div className="eyebrow">AT A GLANCE</div><h2>Today’s snapshot</h2></div><span className="snapshot-icon"><Icon name="grid" size={17}/></span></div>
          <div className="snapshot-list"><div className="snapshot-row"><span className="snapshot-icon-row sky"><Icon name="pulse" size={16}/></span><span className="snapshot-copy"><strong>{number.format(totalRequests)}</strong><small>Requests served</small></span><span className="snapshot-side">{latestRows.length} services</span></div><div className="snapshot-row"><span className="snapshot-icon-row peach"><Icon name="alert" size={16}/></span><span className="snapshot-copy"><strong>{number.format(totalErrors)}</strong><small>Errors recorded</small></span><span className={`snapshot-side ${errorRate > .5 ? 'text-rose' : 'text-green'}`}>{errorRate.toFixed(2)}% rate</span></div><div className="snapshot-row"><span className="snapshot-icon-row mint"><span className="dollar-sign">$</span></span><span className="snapshot-copy"><strong>{money.format(latestCost)}</strong><small>Daily spend</small></span><span className="snapshot-side">{money.format(avgDailyCost)} avg / day</span></div></div>
          <div className="snapshot-callout"><span className="callout-mark"><Icon name={attentionCount ? 'alert' : 'check'} size={15}/></span><span><strong>{attentionCount ? `${attentionCount} services need a look` : 'All services look healthy'}</strong><small>{highLatency ? `${highLatency} over 500 ms p95 · ` : ''}Based on latest available day</small></span><Icon name="chevron" size={16}/></div>
        </aside></section>

        <section className="panel services-panel" id="services"><div className="panel-heading services-heading"><div><div className="eyebrow">SERVICE HEALTH</div><h2>Service breakdown <span className="table-count">{latestRows.length} services</span></h2><p>Latest day · {latestDate ? formatDate(latestDate, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</p></div><button className="export-button" onClick={() => { const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'service-usage-filtered.json'; a.click(); URL.revokeObjectURL(url); }}><Icon name="download" size={15}/> Export</button></div>
          <div className="table-scroll"><table><thead><tr><th>SERVICE</th><th>STATUS</th><th className="align-right">REQUESTS</th><th className="align-right">ERRORS</th><th>ERROR RATE</th><th>P95 LATENCY</th><th className="align-right">COST</th></tr></thead><tbody>
            {loading && !rows.length ? <tr><td colSpan="7" className="empty-row">Loading service data…</td></tr> : servicesLatest.map((row) => <tr key={row.service}><td><div className="service-name"><span className={`service-glyph glyph-${row.service.split('-')[0]}`}>{row.service.slice(0, 1).toUpperCase()}</span><span><strong>{row.service}</strong><small>{row.region}</small></span></div></td><td><span className={`status-pill ${health(row) === 'Watch' ? 'status-watch' : 'status-healthy'}`}><i/>{health(row)}</span></td><td className="align-right numeric">{number.format(row.requests)}</td><td className="align-right numeric">{number.format(row.errors)}</td><td><div className="rate-cell"><span>{row.rate.toFixed(2)}%</span><span className="rate-track"><i className={row.rate >= .5 ? 'rate-high' : ''} style={{ width: `${Math.min(row.rate / 1.2 * 100, 100)}%` }}/></span></div></td><td><span className={`latency ${row.p95_ms >= 500 ? 'latency-high' : ''}`}>{row.p95_ms == null ? '—' : `${number.format(row.p95_ms)} ms`}</span></td><td className="align-right numeric">{money.format(row.cost_usd)}</td></tr>)}
          </tbody></table></div><div className="table-footer"><span><i className="footer-live"/> Updated {lastUpdated.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span><span>Source: 30 days of service usage</span></div>
        </section>
        <footer className="page-footer"><span>Signal operations <span>·</span> Internal</span><span>Built for a clearer start to the day</span></footer>
      </div>
    </main>
  </div>;
}

export default App;
