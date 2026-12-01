import React, { useEffect, useState } from 'react';
import { campusqApi } from '../api/apiClient';
import { useToast } from '../context/ToastContext';
import { AlertIcon, BagIcon, ChartIcon, CheckIcon, StarIcon } from './Icons';

export default function VendorAnalyticsPanel({ onEditLowStockProduct }) {
  const { showToast } = useToast();
  const [range, setRange] = useState('7d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async (targetRange = range) => {
    setLoading(true);
    try {
      const res = await campusqApi.getVendorAnalytics(targetRange);
      setData(res);
    } catch (err) {
      showToast(err.message || 'Failed to load analytics', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics(range);
  }, [range]);

  if (loading && !data) {
    return (
      <div className="card">
        <div className="skeleton-line" style={{ width: '35%', marginBottom: 12 }} />
        <div className="skeleton-line" style={{ width: '100%', height: 150 }} />
      </div>
    );
  }

  const dailySeries = data?.dailySeries || [];
  const maxRevenue = Math.max(
    1,
    ...dailySeries.map((d) => Number(d.revenue || 0))
  );
  const paymentEntries = Object.entries(data?.paymentBreakdown || {});
  const totalPayCount = Math.max(
    1,
    paymentEntries.reduce((acc, [, v]) => acc + Number(v || 0), 0)
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="row-between">
        <div>
          <h3 style={{ margin: 0 }}>Sales &amp; Operations Analytics</h3>
          <p className="muted" style={{ margin: '2px 0 0' }}>
            Live revenue, best-sellers, payment split, and inventory alerts from your order database.
          </p>
        </div>
        <div className="row-gap">
          {[
            { key: '7d', label: 'Last 7 Days' },
            { key: '30d', label: 'Last 30 Days' },
            { key: 'all', label: 'All Time' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`btn btn-sm ${range === opt.key ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setRange(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="kpi-grid-4">
        <div className="kpi-card">
          <span className="kpi-icon" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
            ₹
          </span>
          <div>
            <div className="kpi-label">Range Revenue</div>
            <div className="kpi-value">₹{Number(data?.totalRevenue || 0).toFixed(0)}</div>
          </div>
        </div>
        <div className="kpi-card">
          <span className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
            <BagIcon size={18} />
          </span>
          <div>
            <div className="kpi-label">Orders (Completed / Total)</div>
            <div className="kpi-value">
              {data?.completedOrders ?? 0} / {data?.totalOrders ?? 0}
            </div>
          </div>
        </div>
        <div className="kpi-card">
          <span className="kpi-icon" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
            <ChartIcon size={18} />
          </span>
          <div>
            <div className="kpi-label">Avg. Order Value</div>
            <div className="kpi-value">₹{Number(data?.averageOrderValue || 0).toFixed(0)}</div>
          </div>
        </div>
        <div className="kpi-card">
          <span className="kpi-icon" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}>
            <StarIcon size={18} filled />
          </span>
          <div>
            <div className="kpi-label">Shop Rating</div>
            <div className="kpi-value">
              {data?.reviewCount > 0 ? `${data.averageRating} (${data.reviewCount})` : 'No reviews'}
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h3 style={{ marginTop: 0 }}>Daily Revenue Trend</h3>
          {dailySeries.length === 0 ? (
            <div className="empty-state">Select 7 Days or 30 Days to view daily bar trends.</div>
          ) : (
            <div className="chart-bars-wrap">
              {dailySeries.slice(-14).map((d) => {
                const rev = Number(d.revenue || 0);
                const pct = Math.max(4, Math.round((rev / maxRevenue) * 100));
                return (
                  <div
                    key={d.date}
                    className="chart-bar-col"
                    title={`${d.date}: ₹${rev.toFixed(2)} (${d.orders} orders)`}
                  >
                    <span className="muted" style={{ fontSize: '0.68rem' }}>
                      {rev > 0 ? `₹${rev.toFixed(0)}` : ''}
                    </span>
                    <div className="chart-bar" style={{ height: `${pct}%` }} />
                    <span className="chart-bar-label">{d.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card">
          <h3 style={{ marginTop: 0 }}>Payment &amp; Status Mix</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
            {paymentEntries.map(([method, count]) => {
              const pct = Math.round((Number(count || 0) / totalPayCount) * 100);
              return (
                <div key={method}>
                  <div className="row-between" style={{ fontSize: '0.84rem', marginBottom: 4 }}>
                    <strong>{method.replace('_', ' ')}</strong>
                    <span className="muted">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div style={{ height: 8, borderRadius: 999, background: 'var(--surface-muted)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: method === 'ONLINE_UPI' ? 'var(--primary)' : 'var(--info)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="row-gap" style={{ gap: 8 }}>
            {Object.entries(data?.statusBreakdown || {}).map(([st, cnt]) => (
              <span key={st} className="badge badge-muted">
                {st.replace('_', ' ')}: {cnt}
              </span>
            ))}
          </div>
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <h3 style={{ marginTop: 0 }}>Best-Selling Products</h3>
          {(data?.topProducts || []).length === 0 ? (
            <div className="empty-state">No completed/active sales recorded in this range yet.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Units Sold</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topProducts.map((tp, idx) => (
                    <tr key={`${tp.productName}-${idx}`}>
                      <td style={{ fontWeight: 600 }}>{tp.productName}</td>
                      <td>{tp.unitsSold}</td>
                      <td style={{ fontWeight: 700, color: 'var(--success)' }}>
                        ₹{Number(tp.revenue || 0).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <div className="section-title-row">
            <AlertIcon size={18} />
            <h3>Low Stock Alerts (≤ 8 left)</h3>
          </div>
          {(data?.lowStockProducts || []).length === 0 ? (
            <div className="alert alert-success row-gap" style={{ marginBottom: 0 }}>
              <CheckIcon size={16} />
              <span>All tracked inventory items are well stocked.</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="row-between"
                  style={{
                    padding: '9px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-muted)',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '0.88rem' }}>{p.name}</strong>
                    <div className="muted" style={{ fontSize: '0.78rem' }}>
                      Remaining stock: <strong>{p.stockQuantity}</strong>
                    </div>
                  </div>
                  {onEditLowStockProduct && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onEditLowStockProduct(p)}
                    >
                      Restock
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
