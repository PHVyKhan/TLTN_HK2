import '../../styles/admin/AdminReports.css';
import { useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import { FiDownload, FiCalendar, FiPackage, FiEye, FiArrowRight, FiArchive, FiBarChart2 } from 'react-icons/fi';
import type { TopProduct } from '../../types/admin';
import '../../styles/admin/Dashboard.css';
import '../../styles/admin/AdminTable.css';
import { useNotification } from '../../context/NotificationContext';

const fmt = (v: number | undefined | null) => (v || 0).toLocaleString('vi-VN') + 'đ';

const presetRange = (p: string): { from: string; to: string } => {
  const now = new Date();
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
  return { from: now.toISOString().split('T')[0], to: now.toISOString().split('T')[0] };
};

const PRESET_OPTS = [
  { value: 'week', label: 'Tuần này' },
  { value: 'month', label: 'Tháng này' },
  { value: 'year', label: 'Năm nay' },
  { value: 'custom', label: 'Tùy chỉnh' },
];

const ReportRevenue = () => {
  const { showNotification } = useNotification();
  const [preset, setPreset] = useState('month');
  const initRange = presetRange('month');
  const [from, setFrom] = useState(initRange.from);
  const [to, setTo] = useState(initRange.to);
  const [paymentMethod, setPaymentMethod] = useState('ALL');
  const [downloading, setDownloading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [previewData, setPreviewData] = useState<any[] | null>(null);

  const fetchPreviewData = async (f: string, t: string) => {
    setPreviewing(true);
    try {
      const r = await axiosClient.get(`/admin/orders?from=${f}T00:00:00&to=${t}T23:59:59&size=5&page=0`);
      setPreviewData(r.data?.content || []);
    } catch (e) {
      console.error(e);
      showNotification('error', 'Lỗi khi lấy dữ liệu xem trước.');
    } finally {
      setPreviewing(false);
    }
  };

  const handlePresetChange = (v: string) => {
    setPreset(v);
    if (v !== 'custom') {
      const r = presetRange(v);
      setFrom(r.from);
      setTo(r.to);
      if (previewData !== null) fetchPreviewData(r.from, r.to);
    }
  };

  const handleDateChange = (field: 'from' | 'to', val: string) => {
    if (field === 'from') {
      setFrom(val);
      if (previewData !== null) fetchPreviewData(val, to);
    } else {
      setTo(val);
      if (previewData !== null) fetchPreviewData(from, val);
    }
  };

  const handleExport = async () => {
    setDownloading(true);
    try {
      const res = await axiosClient.get(`/admin/reports/revenue/export?from=${from}&to=${to}&paymentMethod=${paymentMethod}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `doanhthu_${from}_${to}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showNotification('success', 'Xuất báo cáo doanh thu thành công!');
    } catch (err) {
      console.error(err);
      showNotification('error', 'Xuất báo cáo thất bại.');
    } finally {
      setDownloading(false);
    }
  };

  const togglePreview = () => {
    if (previewData !== null) {
      setPreviewData(null);
    } else {
      fetchPreviewData(from, to);
    }
  };

  return (
    <div className="report-card">
      <div className="report-header">
        <div className="report-icon-wrapper report-icon-revenue">
          <FiBarChart2 />
        </div>
        <div>
          <h3 className="report-title">Báo cáo Doanh thu</h3>
          <p className="report-desc">Thống kê doanh thu bán hàng theo từng ngày</p>
        </div>
      </div>
      
      <div className="report-filters">
        <div className="report-filter-row">
          <span className="report-filter-label">Chu kỳ:</span>
          <select className="widget-filter-select ar-preset-select" value={preset} onChange={e => handlePresetChange(e.target.value)}>
            {PRESET_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        
        <div className={`date-filter ${`ar-date-filter ${preset !== 'custom' ? 'ar-disabled' : ''}`}`}>
          <FiCalendar className="ar-icon-primary" />
          <input type="date" value={from} onChange={e => handleDateChange('from', e.target.value)} className="ar-date-input" />
          <span className="ar-date-separator">-</span>
          <input type="date" value={to} onChange={e => handleDateChange('to', e.target.value)} className="ar-date-input" />
        </div>

        <div className="report-filter-row">
          <span className="report-filter-label">Thanh toán:</span>
          <select className="widget-filter-select ar-filter-select" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
            <option value="ALL">Tất cả</option>
            <option value="VNPAY">VNPay</option>
            <option value="COD">Tiền mặt (COD)</option>
          </select>
        </div>

        <div className="report-actions">
          <button className="btn-cancel report-btn" onClick={togglePreview} disabled={previewing}>
            <FiEye /> {previewing ? 'Đang tải...' : (previewData ? 'Ẩn xem trước' : 'Xem trước')}
          </button>
          <button className="report-btn report-btn-export" onClick={handleExport} disabled={downloading}>
            <FiDownload /> {downloading ? 'Đang xuất...' : 'Xuất Excel'}
          </button>
        </div>
      </div>

      {previewData && (
        <div className="report-preview">
          <h4 className="report-preview-title">
            Mẫu dữ liệu xuất Excel <span className="adminreports-auto-151">({from} <FiArrowRight className="adminreports-auto-152"/> {to})</span>
          </h4>
          {previewData.length === 0 ? <p className="text-muted text-sm adminreports-auto-153">Không có dữ liệu trong khoảng thời gian này.</p> : (
            <div className="admin-table-wrap report-preview-table-wrap">
              <table className="admin-table compact-table report-preview-table">
                <thead>
                  <tr>
                    <th className="report-preview-th">Mã ĐH</th>
                    <th className="report-preview-th">Ngày đặt</th>
                    <th className="report-preview-th">Khách hàng</th>
                    <th className="report-preview-th text-right">Tổng tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.map((o: any) => (
                    <tr key={o.id}>
                      <td className="report-preview-td"><strong>{o.orderCode}</strong></td>
                      <td className="report-preview-td">{new Date(o.createdAt).toLocaleDateString('vi-VN')}</td>
                      <td className="report-preview-td">{o.fullName}</td>
                      <td className="report-preview-td text-right revenue-cell">{fmt(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="report-preview-note">
                Hiển thị 5 dòng dữ liệu mẫu đầu tiên. Bấm "Xuất Excel" để tải toàn bộ.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const ReportTopProducts = () => {
  const { showNotification } = useNotification();
  const [preset, setPreset] = useState('month');
  const initRange = presetRange('month');
  const [from, setFrom] = useState(initRange.from);
  const [to, setTo] = useState(initRange.to);
  const [brand, setBrand] = useState('ALL');
  const [downloading, setDownloading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [topProducts, setTopProducts] = useState<TopProduct[] | null>(null);

  const fetchPreviewData = async (f: string, t: string, b: string) => {
    setPreviewing(true);
    try {
      const r = await axiosClient.get(`/admin/dashboard/top-products?from=${f}&to=${t}&brandName=${b}`);
      setTopProducts(Array.isArray(r.data) ? r.data : []);
    } catch (e) {
      console.error(e);
      showNotification('error', 'Lỗi khi lấy dữ liệu xem trước.');
    } finally {
      setPreviewing(false);
    }
  };

  const handlePresetChange = (v: string) => {
    setPreset(v);
    if (v !== 'custom') {
      const r = presetRange(v);
      setFrom(r.from);
      setTo(r.to);
      if (topProducts !== null) fetchPreviewData(r.from, r.to, brand);
    }
  };

  const handleDateChange = (field: 'from' | 'to', val: string) => {
    if (field === 'from') {
      setFrom(val);
      if (topProducts !== null) fetchPreviewData(val, to, brand);
    } else {
      setTo(val);
      if (topProducts !== null) fetchPreviewData(from, val, brand);
    }
  };

  const handleExport = async () => {
    setDownloading(true);
    try {
      const res = await axiosClient.get(`/admin/reports/top-products/export?from=${from}&to=${to}&brandName=${brand}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `topsanpham_${from}_${to}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showNotification('success', 'Xuất báo cáo sản phẩm thành công!');
    } catch (err) {
      console.error(err);
      showNotification('error', 'Xuất báo cáo thất bại.');
    } finally {
      setDownloading(false);
    }
  };

  const togglePreview = () => {
    if (topProducts !== null) {
      setTopProducts(null);
    } else {
      fetchPreviewData(from, to, brand);
    }
  };

  return (
    <div className="report-card">
      <div className="report-header">
        <div className="stat-icon adminreports-auto-154">
          <FiPackage />
        </div>
        <div>
          <h3 className="report-title">Báo cáo Top Sản phẩm</h3>
          <p className="report-desc">Xuất danh sách các mặt hàng bán chạy nhất</p>
        </div>
      </div>
      
      <div className="report-filters">
        <div className="report-filter-row">
          <span className="report-filter-label">Chu kỳ:</span>
          <select className="widget-filter-select ar-preset-select" value={preset} onChange={e => handlePresetChange(e.target.value)}>
            {PRESET_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        
        <div className={`date-filter ${`ar-date-filter ${preset !== 'custom' ? 'ar-disabled' : ''}`}`}>
          <FiCalendar className="adminreports-auto-155" />
          <input type="date" value={from} onChange={e => handleDateChange('from', e.target.value)} className="ar-date-input" />
          <span className="ar-date-separator">-</span>
          <input type="date" value={to} onChange={e => handleDateChange('to', e.target.value)} className="ar-date-input" />
        </div>

        <div className="report-filter-row">
          <span className="report-filter-label">Thương hiệu:</span>
          <select className="widget-filter-select ar-filter-select" value={brand} onChange={e => {
            const b = e.target.value;
            setBrand(b);
            if (topProducts !== null) fetchPreviewData(from, to, b);
          }}>
            <option value="ALL">Tất cả</option>
            <option value="Apple">Apple</option>
            <option value="Samsung">Samsung</option>
            <option value="Xiaomi">Xiaomi</option>
            <option value="Oppo">Oppo</option>
            <option value="Vivo">Vivo</option>
          </select>
        </div>

        <div className="report-actions">
          <button className="btn-cancel report-btn" onClick={togglePreview} disabled={previewing}>
            <FiEye /> {previewing ? 'Đang tải...' : (topProducts ? 'Ẩn xem trước' : 'Xem trước')}
          </button>
          <button className="report-btn report-btn-export-products" onClick={handleExport} disabled={downloading}>
            <FiDownload /> {downloading ? 'Đang xuất...' : 'Xuất Excel'}
          </button>
        </div>
      </div>

      {topProducts && (
        <div className="report-preview">
          <h4 className="report-preview-title">
            Mẫu dữ liệu xuất Excel <span className="adminreports-auto-156">({from} <FiArrowRight className="adminreports-auto-157"/> {to})</span>
          </h4>
          {topProducts.length === 0 ? <p className="text-muted text-sm adminreports-auto-158">Không có dữ liệu trong khoảng thời gian này.</p> : (
            <div className="admin-table-wrap report-preview-table-wrap">
              <table className="admin-table compact-table report-preview-table">
                <thead>
                  <tr>
                    <th className="report-preview-th">Sản phẩm</th>
                    <th className="report-preview-th text-right">Đã bán</th>
                    <th className="report-preview-th text-right">Doanh thu</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.slice(0, 5).map((p, i) => (
                    <tr key={p.productId || i}>
                      <td className="report-preview-td"><div className="product-name-cell adminreports-auto-159">{p.productName}</div></td>
                      <td className="report-preview-td text-right"><strong>{(p as any).quantitySold ?? (p as any).totalSold ?? 0}</strong></td>
                      <td className="report-preview-td text-right revenue-cell">{fmt((p as any).revenue ?? (p as any).totalRevenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="report-preview-note">
                Hiển thị 5 dòng dữ liệu mẫu đầu tiên. Bấm "Xuất Excel" để tải toàn bộ.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const ReportLowStock = () => {
  const { showNotification } = useNotification();
  const [threshold, setThreshold] = useState(5);
  const [downloading, setDownloading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [previewData, setPreviewData] = useState<any[] | null>(null);

  const fetchPreviewData = async (t: number) => {
    setPreviewing(true);
    try {
      const r = await axiosClient.get(`/admin/dashboard/low-stock?threshold=${t}`);
      setPreviewData(Array.isArray(r.data) ? r.data : []);
    } catch (e) {
      console.error(e);
      showNotification('error', 'Lỗi khi lấy dữ liệu xem trước.');
    } finally {
      setPreviewing(false);
    }
  };

  const handleExport = async () => {
    setDownloading(true);
    try {
      const res = await axiosClient.get(`/admin/reports/low-stock/export?threshold=${threshold}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tonkhothap_duoi_${threshold}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showNotification('success', 'Xuất báo cáo tồn kho thành công!');
    } catch (err) {
      console.error(err);
      showNotification('error', 'Xuất báo cáo thất bại.');
    } finally {
      setDownloading(false);
    }
  };

  const togglePreview = () => {
    if (previewData !== null) {
      setPreviewData(null);
    } else {
      fetchPreviewData(threshold);
    }
  };

  return (
    <div className="report-card">
      <div className="report-header">
        <div className="report-icon-wrapper report-icon-cancel">
          <FiArchive />
        </div>
        <div>
          <h3 className="report-title">Báo cáo Tồn kho</h3>
          <p className="report-desc">Xuất danh sách các mặt hàng sắp hết trong kho</p>
        </div>
      </div>
      
      <div className="report-filters">
        <div className="report-filter-row">
          <span className="report-filter-label">Mức cảnh báo:</span>
          <select className="widget-filter-select ar-filter-select" value={threshold} onChange={e => {
            const v = Number(e.target.value);
            setThreshold(v);
            if (previewData !== null) fetchPreviewData(v);
          }}>
            <option value={5}>Dưới 5 sản phẩm</option>
            <option value={10}>Dưới 10 sản phẩm</option>
            <option value={20}>Dưới 20 sản phẩm</option>
            <option value={50}>Dưới 50 sản phẩm</option>
          </select>
        </div>
        
        <div className="report-actions">
          <button className="btn-cancel report-btn" onClick={togglePreview} disabled={previewing}>
            <FiEye /> {previewing ? 'Đang tải...' : (previewData ? 'Ẩn xem trước' : 'Xem trước')}
          </button>
          <button className="btn-primary" onClick={handleExport} disabled={downloading} style={{ flex: 1, display: 'flex', justifyContent: 'center', padding: '0.5rem', gap: '0.4rem', alignItems: 'center', background: 'linear-gradient(135deg, #ef4444, #dc2626)', maxWidth: '300px', border: 'none' }}>
            <FiDownload /> {downloading ? 'Đang xuất...' : 'Xuất Excel'}
          </button>
        </div>
      </div>

      {previewData && (
        <div className="report-preview">
          <h4 className="report-preview-title">
            Mẫu dữ liệu xuất Excel <span className="adminreports-auto-160">(Tồn kho &le; {threshold})</span>
          </h4>
          {previewData.length === 0 ? <p className="text-muted text-sm adminreports-auto-161">Không có sản phẩm nào chạm ngưỡng tồn kho này.</p> : (
            <div className="admin-table-wrap report-preview-table-wrap">
              <table className="admin-table compact-table report-preview-table">
                <thead>
                  <tr>
                    <th className="report-preview-th">Sản phẩm</th>
                    <th className="report-preview-th">Phiên bản</th>
                    <th className="report-preview-th text-right">Tồn kho</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.slice(0, 5).map((p: any) => (
                    <tr key={p.variantId}>
                      <td className="report-preview-td"><div className="product-name-cell">{p.productName}</div></td>
                      <td className="report-preview-td">{p.color}{p.ram ? ` / ${p.ram}GB` : ''}{p.rom ? ` / ${p.rom}GB` : ''}</td>
                      <td className="text-right adminreports-auto-162">{p.stock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="report-preview-note">
                Hiển thị 5 dòng dữ liệu mẫu đầu tiên. Bấm "Xuất Excel" để tải toàn bộ.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const ReportCancelledReturned = () => {
  const { showNotification } = useNotification();
  const [preset, setPreset] = useState('month');
  const initRange = presetRange('month');
  const [from, setFrom] = useState(initRange.from);
  const [to, setTo] = useState(initRange.to);
  const [downloading, setDownloading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [previewData, setPreviewData] = useState<any[] | null>(null);

  const fetchPreviewData = async (f: string, t: string) => {
    setPreviewing(true);
    try {
      const r = await axiosClient.get(`/admin/dashboard/cancelled-returned?from=${f}&to=${t}`);
      setPreviewData(Array.isArray(r.data) ? r.data : []);
    } catch (e) {
      console.error(e);
      showNotification('error', 'Lỗi khi lấy dữ liệu xem trước.');
    } finally {
      setPreviewing(false);
    }
  };

  const handlePresetChange = (v: string) => {
    setPreset(v);
    if (v !== 'custom') {
      const r = presetRange(v);
      setFrom(r.from);
      setTo(r.to);
      if (previewData !== null) fetchPreviewData(r.from, r.to);
    }
  };

  const handleDateChange = (field: 'from' | 'to', val: string) => {
    if (field === 'from') {
      setFrom(val);
      if (previewData !== null) fetchPreviewData(val, to);
    } else {
      setTo(val);
      if (previewData !== null) fetchPreviewData(from, val);
    }
  };

  const handleExport = async () => {
    setDownloading(true);
    try {
      const res = await axiosClient.get(`/admin/reports/cancelled-returned/export?from=${from}&to=${to}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `donhuytra_${from}_${to}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showNotification('success', 'Xuất báo cáo hủy/trả thành công!');
    } catch (err) {
      console.error(err);
      showNotification('error', 'Xuất báo cáo thất bại.');
    } finally {
      setDownloading(false);
    }
  };

  const togglePreview = () => {
    if (previewData !== null) {
      setPreviewData(null);
    } else {
      fetchPreviewData(from, to);
    }
  };

  return (
    <div className="report-card">
      <div className="report-header">
        <div className="report-icon-wrapper report-icon-cancel">
          <FiCalendar />
        </div>
        <div>
          <h3 className="report-title">Báo cáo Hủy / Hoàn trả</h3>
          <p className="report-desc">Danh sách các đơn hàng đã bị hủy hoặc trả hàng</p>
        </div>
      </div>
      
      <div className="report-filters">
        <div className="report-filter-row">
          <span className="report-filter-label">Chu kỳ:</span>
          <select className="widget-filter-select ar-preset-select" value={preset} onChange={e => handlePresetChange(e.target.value)}>
            {PRESET_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        
        {preset === 'custom' && (
          <div className="report-filter-row">
            <span className="report-filter-label">Từ:</span>
            <input type="date" value={from} onChange={e => handleDateChange('from', e.target.value)} className="widget-filter-select adminreports-auto-163" />
            <span className="report-filter-label">Đến:</span>
            <input type="date" value={to} onChange={e => handleDateChange('to', e.target.value)} className="widget-filter-select adminreports-auto-164" />
          </div>
        )}
        
        <div className="report-actions">
          <button className="btn-cancel report-btn" onClick={togglePreview} disabled={previewing}>
            <FiEye /> {previewing ? 'Đang tải...' : (previewData ? 'Ẩn xem trước' : 'Xem trước')}
          </button>
          <button className="report-btn report-btn-export-cancel" onClick={handleExport} disabled={downloading}>
            <FiDownload /> {downloading ? 'Đang xuất...' : 'Xuất Excel'}
          </button>
        </div>
      </div>

      {previewData && (
        <div className="report-preview">
          <h4 className="report-preview-title">
            Mẫu dữ liệu xuất Excel
          </h4>
          {previewData.length === 0 ? <p className="text-muted text-sm adminreports-auto-165">Không có dữ liệu trong khoảng thời gian này.</p> : (
            <div className="admin-table-wrap report-preview-table-wrap">
              <table className="admin-table compact-table report-preview-table">
                <thead>
                  <tr>
                    <th className="report-preview-th">Mã ĐH</th>
                    <th className="report-preview-th">Khách hàng</th>
                    <th className="report-preview-th">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.map((d: any, idx: number) => (
                    <tr key={idx}>
                      <td className="report-preview-td-bold">{d.orderCode}</td>
                      <td className="report-preview-td">{d.fullName}</td>
                      <td className="report-preview-td">
                        <span className={`status-badge ${d.orderStatus === 'CANCELLED' ? 'status-cancelled' : 'status-returned'}`}>
                          {d.orderStatus === 'CANCELLED' ? 'Đã hủy' : 'Trả hàng'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="report-preview-note">
                Hiển thị 5 dòng dữ liệu mẫu đầu tiên. Bấm "Xuất Excel" để tải toàn bộ.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const AdminReports = () => {
  return (
    <div className="admin-page">
      <div className="page-header adminreports-auto-166">
        <div>
          <h1 className="page-title">Báo cáo & Thống kê</h1>
          <p className="page-subtitle">Xem trước số liệu và xuất dữ liệu ra file Excel phục vụ tính toán</p>
        </div>
      </div>

      
      <div className="reports-grid">
        <ReportRevenue />
        <ReportTopProducts />
        <ReportLowStock />
        <ReportCancelledReturned />
      </div>
    </div>
  );
};

export default AdminReports;
