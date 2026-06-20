import '../../styles/admin/Dashboard.css';
import { useCallback, useEffect, useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import {
  FiTrendingUp, FiShoppingBag, FiPackage, FiUsers,
  FiArrowUp, FiArrowDown, FiAlertTriangle, FiCpu, FiRefreshCw
} from 'react-icons/fi';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import type {
  DashboardSummary, RevenuePoint, OrderStatusDistribution,
  TopProduct, TopCustomer, RecentOrderItem
} from '../../types/admin';
import '../../styles/admin/Dashboard.css';


const fmt = (v: number | undefined | null) => (v || 0).toLocaleString('vi-VN') + 'đ';
const getLastName = (name?: string) => {
  if (!name) return 'Khách';
  const parts = name.trim().split(' ');
  return parts[parts.length - 1];
};

const presetRange = (p: string): { from: string; to: string } => {
  const now = new Date();
  if (p === 'today') {
    const t = now.toISOString().split('T')[0];
    return { from: t, to: t };
  }
  if (p === 'week') {
    const day = now.getDay();
    const f = new Date(now);
    f.setDate(now.getDate() - (day === 0 ? 6 : day - 1)); 
    const t = new Date(f);
    t.setDate(f.getDate() + 6); 
    return { from: f.toISOString().split('T')[0], to: t.toISOString().split('T')[0] };
  }
  if (p === 'month') {
    const f = new Date(now.getFullYear(), now.getMonth(), 1);
    const t = new Date(now.getFullYear(), now.getMonth() + 1, 0); 
    return { from: f.toISOString().split('T')[0], to: t.toISOString().split('T')[0] };
  }
  if (p === 'year') {
    return { from: `${now.getFullYear()}-01-01`, to: `${now.getFullYear()}-12-31` };
  }
  return { from: '2020-01-01', to: now.toISOString().split('T')[0] };
};

const computePrevRange = (p: string, from: string, to: string) => {
  const now = new Date();
  if (p === 'today') {
    const d = new Date(now); d.setFullYear(d.getFullYear() - 1);
    const ds = d.toISOString().split('T')[0];
    return { prevFrom: ds, prevTo: ds, label: 'Năm trước' };
  }
  if (p === 'week') {
    const f = new Date(from); const t2 = new Date(to);
    f.setDate(f.getDate() - 7); t2.setDate(t2.getDate() - 7);
    return { prevFrom: f.toISOString().split('T')[0], prevTo: t2.toISOString().split('T')[0], label: 'Tuần trước' };
  }
  if (p === 'month') {
    const dFrom = new Date(from);
    const prevFrom = new Date(dFrom.getFullYear(), dFrom.getMonth() - 1, 1);
    const prevTo = new Date(dFrom.getFullYear(), dFrom.getMonth(), 0);
    return { prevFrom: prevFrom.toISOString().split('T')[0], prevTo: prevTo.toISOString().split('T')[0], label: 'Tháng trước' };
  }
  if (p === 'year') {
    const dFrom = new Date(from);
    return {
      prevFrom: `${dFrom.getFullYear() - 1}-01-01`,
      prevTo: `${dFrom.getFullYear() - 1}-12-31`,
      label: 'Năm trước',
    };
  }
  if (from && to) {
    const f = new Date(from); const t2 = new Date(to);
    const diff = Math.round((t2.getTime() - f.getTime()) / 86400000) + 1;
    const pf = new Date(f); pf.setDate(pf.getDate() - diff);
    const pt = new Date(t2); pt.setDate(pt.getDate() - diff);
    return { prevFrom: pf.toISOString().split('T')[0], prevTo: pt.toISOString().split('T')[0], label: `${diff} ngày trước` };
  }
  return null;
};

const fillGaps = (data: RevenuePoint[], preset: string, from: string, to: string) => {
  if (preset === 'all' || preset === 'today' || !from || !to) return data;
  
  const map = new Map<string, number>();
  data.forEach(d => map.set(d.date, d.revenue));

  const filled: RevenuePoint[] = [];
  if (preset === 'year') {
    const y = from.substring(0, 4);
    for (let i = 1; i <= 12; i++) {
      const k = `${y}-${i.toString().padStart(2, '0')}`;
      filled.push({ date: k, revenue: map.get(k) || 0 });
    }
  } else {
    
    const dFrom = new Date(from);
    const dTo = new Date(to);
    for (let d = new Date(dFrom); d <= dTo; d.setDate(d.getDate() + 1)) {
      const k = d.toISOString().split('T')[0];
      filled.push({ date: k, revenue: map.get(k) || 0 });
    }
  }
  return filled;
};

const ORDER_STATUS_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  PENDING:          { label: 'Chờ xử lý',    color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  CONFIRMED:        { label: 'Đã xác nhận',  color: '#0284c7', bg: 'rgba(2,132,199,0.12)' },
  SHIPPING:         { label: 'Đang giao',    color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
  DELIVERED:        { label: 'Đã giao hàng', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  CANCELLED:        { label: 'Đã hủy',       color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
  RETURNED:         { label: 'Đã trả hàng',  color: '#64748b', bg: 'rgba(100,116,139,0.12)' },
  RETURN_REQUESTED: { label: 'Y/c trả hàng', color: '#dc2626', bg: 'rgba(220,38,38,0.12)' },
};

const PRESET_OPTS = [
  { value: 'today', label: 'Hôm nay' },
  { value: 'week',  label: 'Tuần này' },
  { value: 'month', label: 'Tháng này' },
  { value: 'year',  label: 'Năm nay' },
  { value: 'all',   label: 'Tất cả' },
];

const PIE_COLORS = ['#0284c7', '#10b981', '#f59e0b', '#dc2626', '#8b5cf6', '#64748b', '#ec4899'];


const WidgetFilter = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <select className="widget-filter-select" value={value} onChange={e => onChange(e.target.value)}>
    {PRESET_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>
);


const Dashboard = () => {
  
  const [statsPreset, setStatsPreset] = useState('month');
  const [summary, setSummary]         = useState<DashboardSummary | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  
  const [chartPreset, setChartPreset] = useState('year');
  const [chart, setChart]             = useState<RevenuePoint[]>([]);
  const [chartPrev, setChartPrev]     = useState<RevenuePoint[]>([]);
  const [prevLabel, setPrevLabel]     = useState('Kỳ trước');
  const [chartLoading, setChartLoading] = useState(true);

  
  const [statusPreset, setStatusPreset] = useState('month');
  const [statusChart, setStatusChart]   = useState<OrderStatusDistribution[]>([]);
  const [statusLoading, setStatusLoading] = useState(true);

  
  const [topProdPreset, setTopProdPreset] = useState('all');
  const [topProducts, setTopProducts]     = useState<TopProduct[]>([]);
  const [topProdLoading, setTopProdLoading] = useState(true);

  
  const [recentOrders, setRecentOrders]   = useState<RecentOrderItem[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);

  
  const [topCustPreset, setTopCustPreset] = useState('month');
  const [topCustomers, setTopCustomers]   = useState<TopCustomer[]>([]);
  const [topCustLoading, setTopCustLoading] = useState(true);

  
  const [syncing, setSyncing]       = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    const { from, to } = presetRange(statsPreset);
    try {
      const r = await axiosClient.get(`/admin/dashboard/summary?from=${from}&to=${to}`);
      setSummary(r.data);
    } catch (e) { console.error(e); }
    finally { setStatsLoading(false); }
  }, [statsPreset]);

  const fetchChart = useCallback(async () => {
    setChartLoading(true);
    const { from, to } = presetRange(chartPreset);
    try {
      const r = await axiosClient.get(`/admin/dashboard/revenue-chart?from=${from}&to=${to}`);
      const cur: RevenuePoint[] = Array.isArray(r.data)
        ? r.data.map((c: any) => Array.isArray(c) ? { date: String(c[0]), revenue: Number(c[1] || 0) } : c)
        : [];
      setChart(cur);

      const prev = chartPreset !== 'all' ? computePrevRange(chartPreset, from, to) : null;
      if (prev) {
        setPrevLabel(prev.label);
        try {
          const r2 = await axiosClient.get(`/admin/dashboard/revenue-chart?from=${prev.prevFrom}&to=${prev.prevTo}`);
          const prevData: RevenuePoint[] = Array.isArray(r2.data)
            ? r2.data.map((c: any) => Array.isArray(c) ? { date: String(c[0]), revenue: Number(c[1] || 0) } : c)
            : [];
          setChartPrev(prevData);
        } catch { setChartPrev([]); }
      } else {
        setChartPrev([]);
      }
    } catch (e) { console.error(e); }
    finally { setChartLoading(false); }
  }, [chartPreset]);

  const fetchStatus = useCallback(async () => {
    setStatusLoading(true);
    const { from, to } = presetRange(statusPreset);
    try {
      const r = await axiosClient.get(`/admin/dashboard/status-distribution?from=${from}&to=${to}`);
      setStatusChart(Array.isArray(r.data)
        ? r.data.map((c: any) => Array.isArray(c) ? { status: String(c[0]), count: Number(c[1] || 0) } : c)
        : []);
    } catch (e) { console.error(e); }
    finally { setStatusLoading(false); }
  }, [statusPreset]);

  const fetchTopProducts = useCallback(async () => {
    setTopProdLoading(true);
    const { from, to } = presetRange(topProdPreset);
    try {
      const r = await axiosClient.get(`/admin/dashboard/top-products?from=${from}&to=${to}`);
      setTopProducts(Array.isArray(r.data) ? r.data : []);
    } catch (e) { console.error(e); }
    finally { setTopProdLoading(false); }
  }, [topProdPreset]);

  const fetchRecentOrders = useCallback(async () => {
    setRecentLoading(true);
    try {
      const r = await axiosClient.get('/admin/dashboard/recent-orders');
      setRecentOrders(Array.isArray(r.data) ? r.data : []);
    } catch (e) { console.error(e); }
    finally { setRecentLoading(false); }
  }, []);

  const fetchTopCustomers = useCallback(async () => {
    setTopCustLoading(true);
    const { from, to } = presetRange(topCustPreset);
    try {
      const r = await axiosClient.get(`/admin/dashboard/top-customers?from=${from}&to=${to}`);
      setTopCustomers(Array.isArray(r.data) ? r.data : []);
    } catch (e) { console.error(e); }
    finally { setTopCustLoading(false); }
  }, [topCustPreset]);

  useEffect(() => { fetchStats(); },        [fetchStats]);
  useEffect(() => { fetchChart(); },        [fetchChart]);
  useEffect(() => { fetchStatus(); },       [fetchStatus]);
  useEffect(() => { fetchTopProducts(); },  [fetchTopProducts]);
  useEffect(() => { fetchRecentOrders(); }, [fetchRecentOrders]);
  useEffect(() => { fetchTopCustomers(); }, [fetchTopCustomers]);

  const handleSyncAI = async () => {
    if (syncing) return;
    setSyncing(true); setSyncResult(null);
    try {
      const res = await axiosClient.post('/chat/ingest');
      setSyncResult(res.data?.message || 'Đồng bộ thành công!');
    } catch (e: any) {
      setSyncResult('Lỗi: ' + (e?.response?.data || e?.message || 'Không xác định'));
    } finally { setSyncing(false); }
  };

  
  const { from, to } = presetRange(chartPreset);
  const prev = computePrevRange(chartPreset, from, to);
  
  const filledCur = fillGaps(chart, chartPreset, from, to);
  const filledPrev = fillGaps(chartPrev, chartPreset, prev?.prevFrom || '', prev?.prevTo || '');

  const maxLen = Math.max(filledCur.length, filledPrev.length);
  const mergedChart = Array.from({ length: maxLen }, (_, i) => ({
    date: filledCur[i]?.date ?? filledPrev[i]?.date ?? String(i),
    revenue: filledCur[i]?.revenue ?? null,
    prevRevenue: filledPrev[i]?.revenue ?? null,
  }));

  const hasPrevData = chartPrev.length > 0 && chartPrev.some(d => d.revenue > 0);
  const lowStock   = summary?.lowStockProducts || [];
  const outOfStock = lowStock.filter(p => p.stock === 0).length;
  const lowCount   = lowStock.filter(p => p.stock > 0).length;
  const statsLabel = PRESET_OPTS.find(o => o.value === statsPreset)?.label?.toUpperCase() ?? '';

  return (
    <div className="dashboard-page">
      {lowStock.length > 0 && (
        <div className="alert-banner alert-banner--warning">
          <FiAlertTriangle className="alert-icon" />
          <div className="alert-content">
            <strong>Cảnh báo Tồn kho</strong>
            <span>
              {outOfStock > 0 && `${outOfStock} sản phẩm hết hàng`}
              {outOfStock > 0 && lowCount > 0 && ' — '}
              {lowCount > 0 && `${lowCount} sản phẩm sắp hết hàng`}
            </span>
          </div>
        </div>
      )}

      <div className="page-header dashboard-auto-201">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Tổng quan hiệu suất kinh doanh</p>
        </div>
      </div>

      <div className="section-header">
        <span className="section-title">Thống kê tổng quan</span>
        <WidgetFilter value={statsPreset} onChange={setStatsPreset} />
      </div>

      <div className="stat-cards">
        <div className="stat-card stat-card--revenue">
          <div className="stat-icon"><FiTrendingUp /></div>
          <div className="stat-card-body">
            <div className="stat-value">{statsLoading ? '—' : fmt(summary?.revenue)}</div>
            <div className="stat-label">Doanh thu ({statsLabel})</div>
            {!statsLoading && summary?.growthRevenue != null && (
              <span className="stat-growth" style={{ color: (summary.growthRevenue ?? 0) >= 0 ? '#10b981' : '#ef4444' }}>
                {(summary.growthRevenue ?? 0) >= 0 ? <FiArrowUp /> : <FiArrowDown />}
                {Math.abs(summary.growthRevenue ?? 0).toFixed(1)}% kỳ trước
              </span>
            )}
          </div>
        </div>

        <div className="stat-card stat-card--orders">
          <div className="stat-icon"><FiShoppingBag /></div>
          <div className="stat-card-body">
            <div className="stat-value">{statsLoading ? '—' : summary?.ordersCount || 0}</div>
            <div className="stat-label">Đơn hàng ({statsLabel})</div>
            {!statsLoading && summary?.growthOrders != null && (
              <span className="stat-growth" style={{ color: (summary.growthOrders ?? 0) >= 0 ? '#10b981' : '#ef4444' }}>
                {(summary.growthOrders ?? 0) >= 0 ? <FiArrowUp /> : <FiArrowDown />}
                {Math.abs(summary.growthOrders ?? 0).toFixed(1)}% kỳ trước
              </span>
            )}
          </div>
        </div>

        <div className="stat-card stat-card--customers">
          <div className="stat-icon"><FiUsers /></div>
          <div className="stat-card-body">
            <div className="stat-value">{statsLoading ? '—' : summary?.newCustomers || 0}</div>
            <div className="stat-label">Khách hàng mới ({statsLabel})</div>
            {!statsLoading && summary?.growthCustomers != null && (
              <span className="stat-growth" style={{ color: (summary.growthCustomers ?? 0) >= 0 ? '#8b5cf6' : '#ef4444' }}>
                {(summary.growthCustomers ?? 0) >= 0 ? <FiArrowUp /> : <FiArrowDown />}
                {Math.abs(summary.growthCustomers ?? 0).toFixed(1)}% kỳ trước
              </span>
            )}
          </div>
        </div>

        <div className="stat-card stat-card--products">
          <div className="stat-icon"><FiPackage /></div>
          <div className="stat-card-body">
            <div className="stat-value">
              {statsLoading ? '—' : fmt(
                summary?.ordersCount && summary.ordersCount > 0
                  ? (summary.revenue || 0) / summary.ordersCount
                  : 0
              )}
            </div>
            <div className="stat-label">Giá trị TB đơn ({statsLabel})</div>
          </div>
        </div>
      </div>

      <div className="dashboard-charts-row">
        <div className="dash-card">
          <div className="widget-header">
            <div className="dashboard-auto-202">
              <span className="dash-card-title dashboard-auto-203">
                Biểu đồ Doanh thu
              </span>
              <div className="chart-inline-legend">
                <span className="cil-item cil-item--primary">
                  <span className="cil-line" />
                  Doanh thu
                </span>
                {hasPrevData && (
                  <span className="cil-item cil-item--prev">
                    <span className="cil-line cil-line--dashed" />
                    {prevLabel}
                  </span>
                )}
              </div>
            </div>
            <WidgetFilter value={chartPreset} onChange={setChartPreset} />
          </div>

          {!chartLoading && chartPreset !== 'all' && !hasPrevData && chart.length > 0 && (
            <div className="no-compare-notice">
              Không có dữ liệu {prevLabel?.toLowerCase()} để so sánh
            </div>
          )}

          <div className="chart-body" style={{ opacity: chartLoading ? 0.45 : 1, transition: 'opacity 0.22s ease' }}>
            {chart.length === 0 && !chartLoading
              ? <p className="chart-empty">Không có dữ liệu</p>
              : chart.length === 0
              ? <div className="widget-loading dashboard-auto-204" />
              : (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={mergedChart} margin={{ top: 15, right: 15, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="date" tickFormatter={t => t.slice(5)} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={v => `${(v / 1000000).toFixed(0)}M`} tick={{ fill: '#64748b', fontSize: 10 }} width={35} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(v: any, name: any) => [fmt(Number(v || 0)), name === 'revenue' ? 'Kỳ này' : prevLabel]}
                      labelFormatter={l => `Ngày: ${l}`}
                      contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: 11 }}
                    />
                    {chartPrev.length > 0 && (
                      <Line type="monotone" dataKey="prevRevenue" stroke="#f97316" strokeWidth={2} strokeDasharray="5 3" dot={false} connectNulls />
                    )}
                    <Line type="monotone" dataKey="revenue" stroke="#0284c7" strokeWidth={2.5} dot={{ r: 3, fill: '#0284c7', stroke: 'white', strokeWidth: 1.5 }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              )
            }
          </div>
        </div>

        <div className="dash-card">
          <div className="widget-header">
            <span className="dash-card-title dashboard-auto-205">
              Trạng thái đơn hàng
            </span>
            <WidgetFilter value={statusPreset} onChange={setStatusPreset} />
          </div>
          <div className="chart-body" style={{ opacity: statusLoading ? 0.45 : 1, transition: 'opacity 0.22s ease' }}>
            {statusChart.length === 0 && !statusLoading
              ? <p className="chart-empty">Không có dữ liệu</p>
              : statusChart.length === 0
              ? <div className="widget-loading dashboard-auto-206" />
              : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={statusChart} cx="42%" cy="50%"
                      innerRadius={52} outerRadius={78}
                      paddingAngle={3} dataKey="count" nameKey="status"
                    >
                      {statusChart.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v, name) => [v, ORDER_STATUS_LABELS[String(name ?? '')]?.label || String(name ?? '')]} />
                    <Legend
                      verticalAlign="middle" align="right" layout="vertical" iconType="circle"
                      wrapperStyle={{ fontSize: 10, right: 0, lineHeight: '22px' }}
                      formatter={value => ORDER_STATUS_LABELS[value]?.label || value}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )
            }
          </div>
        </div>
      </div>

      <div className="dashboard-bottom-grid">
        <div className="dash-card">
          <div className="widget-header">
            <span className="dash-card-title dashboard-auto-207">
              Top Sản Phẩm Bán Chạy
            </span>
            <WidgetFilter value={topProdPreset} onChange={setTopProdPreset} />
          </div>
          <div style={{ opacity: topProdLoading ? 0.5 : 1, transition: 'opacity 0.2s' }}>
            {topProducts.length === 0 && !topProdLoading
              ? <p className="chart-empty">Không có dữ liệu</p>
              : topProducts.length === 0
              ? <div className="widget-loading" />
              : (
                <table className="compact-table">
                  <thead>
                    <tr>
                      <th>Sản phẩm</th>
                      <th className="text-right dashboard-auto-208">Đã bán</th>
                      <th className="text-right dashboard-auto-209">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topProducts.slice(0, 8).map((p) => (
                      <tr key={p.productId}>
                        <td className="product-name-cell">
                          {p.productName}
                        </td>
                        <td className="text-right"><strong>{(p as any).quantitySold ?? (p as any).totalSold ?? 0}</strong></td>
                        <td className="text-right revenue-cell">{fmt((p as any).revenue ?? (p as any).totalRevenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            }
          </div>
        </div>

        <div className="dash-card">
          <div className="widget-header">
            <span className="dash-card-title dashboard-auto-210">
              Đơn Hàng Gần Đây
            </span>
            <button className="widget-refresh-btn" onClick={fetchRecentOrders} title="Tải lại">
              <FiRefreshCw size={11} style={{ animation: recentLoading ? 'spin 1s linear infinite' : 'none' }} />
            </button>
          </div>
          <div style={{ opacity: recentLoading ? 0.5 : 1, transition: 'opacity 0.2s' }}>
            {recentOrders.length === 0 && !recentLoading
              ? <p className="chart-empty">Không có dữ liệu</p>
              : recentOrders.length === 0
              ? <div className="widget-loading" />
              : (
                <table className="compact-table">
                  <thead>
                    <tr>
                      <th>Mã ĐH</th>
                      <th>Khách hàng</th>
                      <th>Ngày đặt</th>
                      <th className="text-right">Tổng tiền</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map(o => {
                      const st = ORDER_STATUS_LABELS[o.orderStatus] || { label: o.orderStatus, color: '#64748b', bg: '#f1f5f9' };
                      const d = o.createdAt ? new Date(o.createdAt) : null;
                      const dateStr = d ? `${d.getDate().toString().padStart(2,'0')}/${(d.getMonth()+1).toString().padStart(2,'0')} ${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}` : '—';
                      return (
                        <tr key={o.id}>
                          <td><span className="order-code">#{String(o.orderCode || o.id).slice(-3)}</span></td>
                          <td className="customer-cell">{getLastName(o.customerName)}</td>
                          <td className="date-cell">{dateStr}</td>
                          <td className="text-right"><strong>{fmt(o.total)}</strong></td>
                          <td>
                            <span className="order-status-badge" style={{ color: st.color, background: st.bg }}>
                              {st.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )
            }
          </div>
        </div>

        <div className="dash-card">
          <div className="widget-header">
            <span className="dash-card-title dashboard-auto-211">
              Top Khách Hàng
            </span>
            <WidgetFilter value={topCustPreset} onChange={setTopCustPreset} />
          </div>
          <div style={{ opacity: topCustLoading ? 0.5 : 1, transition: 'opacity 0.2s' }}>
            {topCustomers.length === 0 && !topCustLoading
              ? <p className="chart-empty">Không có dữ liệu</p>
              : topCustomers.length === 0
              ? <div className="widget-loading" />
              : (
                <table className="compact-table">
                  <thead>
                    <tr>
                      <th>Khách hàng</th>
                      <th className="text-right dashboard-auto-212">Số đơn</th>
                      <th className="text-right dashboard-auto-213">Chi tiêu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topCustomers.map((c, i) => (
                      <tr key={c.userId || i}>
                        <td>
                          <div className="customer-info">
                            <span className="customer-name">{c.fullName}</span>
                            <span className="customer-email">{c.email}</span>
                          </div>
                        </td>
                        <td className="text-right"><strong>{c.ordersCount}</strong></td>
                        <td className="text-right revenue-cell">{fmt(c.totalSpent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            }
          </div>
        </div>
      </div>

      
      <div className="dash-card ai-sync-card">
        <div className="ai-sync-inner">
          <div className="ai-sync-info">
            <div className="ai-sync-icon"><FiCpu /></div>
            <div>
              <div className="ai-sync-title">Đồng bộ dữ liệu AI Chatbox</div>
              <div className="ai-sync-desc">Cập nhật Vector Store từ danh sách sản phẩm hiện tại (chỉ thêm sản phẩm mới, bỏ qua đã có)</div>
            </div>
          </div>
          <div className="dashboard-auto-214">
            {syncResult && (
              <span className={`sync-result ${syncResult.startsWith('Lỗi') ? 'sync-result--error' : 'sync-result--ok'}`}>
                {syncResult}
              </span>
            )}
            <button onClick={handleSyncAI} disabled={syncing} className={`btn-sync ${syncing ? 'btn-sync--loading' : ''}`}>
              <FiRefreshCw style={{ animation: syncing ? 'spin 1s linear infinite' : 'none' }} />
              {syncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}
            </button>
          </div>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
