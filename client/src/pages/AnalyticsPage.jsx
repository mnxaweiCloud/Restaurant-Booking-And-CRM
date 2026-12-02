import { useState, useEffect, useCallback } from 'react';
import api from '../api/client';
import AppShell from '../components/AppShell';

export default function AnalyticsPage() {
  const [range, setRange] = useState('today');
  const [period, setPeriod] = useState('all');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    try {
      setError('');
      const res = await api.get('/analytics', { params: { range, period } });
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to compute analytics.');
    }
  }, [range, period]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const kpis = data?.kpis;
  const peakHours = data?.peakHours || [];
  const maxPeak = Math.max(1, ...peakHours.map((h) => h.covers));
  const peakEntry = peakHours.reduce(
    (best, cur) => (cur.covers > best.covers ? cur : best),
    { hour: '12 PM', covers: 0 }
  );

  return (
    <AppShell
      servicePeriod={period === 'dinner' ? 'dinner' : 'lunch'}
      onServicePeriodChange={(p) => setPeriod((prev) => (prev === p ? 'all' : p))}
      statusPillText={range === 'today' ? 'Today · Live' : '7-Day Shift View'}
    >
      <main className="workspace-single">
        {error && <div className="alert-banner alert-error">{error}</div>}

        <div className="floor-toolbar">
          <div>
            <h1 className="section-heading">Shift &amp; Utilization Overview</h1>
            <p className="brand-subtitle">
              Real-time metrics calculated from MongoDB reservations, table turns, and walk-in records.
            </p>
          </div>

          <div className="chip-row">
            <div className="segmented-control">
              <button
                type="button"
                className={`segmented-btn ${range === 'today' ? 'active' : ''}`}
                onClick={() => setRange('today')}
              >
                Today
              </button>
              <button
                type="button"
                className={`segmented-btn ${range === 'week' ? 'active' : ''}`}
                onClick={() => setRange('week')}
              >
                This Week
              </button>
            </div>

            <div className="segmented-control">
              {['all', 'lunch', 'dinner'].map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`segmented-btn ${period === p ? 'active' : ''}`}
                  onClick={() => setPeriod(p)}
                >
                  {p === 'all' ? 'All Shifts' : p === 'lunch' ? 'Lunch' : 'Dinner'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4-Column KPI Strip */}
        <section className="kpi-strip" aria-label="Shift Key Metrics">
          <article className="kpi-card">
            <span className="kpi-label">Covers Seated</span>
            <div className="kpi-main-row">
              <span className="kpi-big tabular">{kpis?.coversSeated ?? 0}</span>
              <span className="badge badge-available tabular">
                ${kpis?.totalRevenue ?? 0} est.
              </span>
            </div>
            <span className="kpi-sub tabular">
              {kpis?.bookedCovers ?? 0} booked · {kpis?.walkinCovers ?? 0} walk-ins
            </span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Avg Table Turn</span>
            <div className="kpi-main-row">
              <span className="kpi-big tabular">{kpis?.avgTurnMinutes ?? 48}m</span>
              <span className="badge badge-seated">Target: 50m</span>
            </div>
            <span className="kpi-sub">Calculated from completed turns</span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Table Utilization</span>
            <div className="kpi-main-row">
              <span className="kpi-big tabular">{kpis?.tableUtilizationPct ?? 0}%</span>
              <span className="badge badge-reserved">Live Floor</span>
            </div>
            <span className="kpi-sub tabular">
              {kpis?.activeTables ?? 0} of {kpis?.totalTables ?? 14} tables active
            </span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">No-Show Rate</span>
            <div className="kpi-main-row">
              <span className="kpi-big tabular">{kpis?.noShowRatePct ?? 0}%</span>
              <span className="badge badge-waiting tabular">
                {kpis?.noShowCount ?? 0} Parties
              </span>
            </div>
            <span className="kpi-sub tabular">
              {kpis?.waitlistWaiting ?? 0} parties currently on waitlist
            </span>
          </article>
        </section>

        {/* Peak Hours & Zone Utilization */}
        <div className="analytics-grid">
          <section className="panel-surface">
            <div className="panel-header">
              <h2 className="panel-title">Peak Covers by Hour</h2>
              <span className="badge badge-reserved tabular">
                Peak: {peakEntry.hour} ({peakEntry.covers} covers)
              </span>
            </div>

            <div className="bar-chart">
              {peakHours.map((slot) => {
                const heightPct = Math.max(8, Math.round((slot.covers / maxPeak) * 100));
                return (
                  <div key={slot.hour} className="bar-col">
                    <span className="table-seats tabular">{slot.covers}</span>
                    <div className="bar-fill-track">
                      <div className="bar-fill" style={{ height: `${heightPct}%` }} />
                    </div>
                    <span className="brand-subtitle tabular">{slot.hour}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="panel-surface">
            <h2 className="panel-title">Zone Utilization &amp; Source Mix</h2>

            <div className="field-group">
              {(data?.zoneBreakdown || []).map((z) => (
                <div key={z.zone} className="field-group">
                  <div className="panel-header">
                    <span className="queue-guest-name">{z.label}</span>
                    <span className="brand-subtitle tabular">
                      {z.utilizationPct}% · {z.covers} covers ({z.tableCount} tables)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${z.utilizationPct}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="inspector-divider" />

            <div className="field-group">
              <div className="panel-header">
                <span className="queue-guest-name">Reservation vs. Walk-In Ratio</span>
                <span className="brand-subtitle tabular">
                  {data?.sourceRatio?.bookedPct ?? 0}% Booked · {data?.sourceRatio?.walkinPct ?? 0}% Walk-In
                </span>
              </div>
              <div className="ratio-track">
                <div
                  className="ratio-booked"
                  style={{ width: `${data?.sourceRatio?.bookedPct ?? 50}%` }}
                />
              </div>
            </div>
          </section>
        </div>
      </main>
    </AppShell>
  );
}
