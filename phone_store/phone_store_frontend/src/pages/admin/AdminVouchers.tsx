import '../../styles/admin/AdminVouchers.css';
﻿import { useEffect, useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import {
  FiSearch, FiPlus, FiEdit2, FiTrash2, FiChevronLeft, FiChevronRight,
  FiX, FiCheck, FiRefreshCw, FiShoppingBag, FiTruck, FiTag, FiGrid, FiArrowRight, FiAlertTriangle
} from 'react-icons/fi';
import type { AdminVoucher, OptionType } from '../../types/admin';
import '../../styles/admin/AdminTable.css';
import { useNotification } from '../../context/NotificationContext';

const fmtDate = (s: string | null | undefined) => {
  if (!s) return '—';
  const d = new Date(s);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const fmtDateOnly = (s: string | null | undefined) => {
  if (!s) return '—';
  const d = new Date(s);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

const emptyForm = () => ({
  code: '',
  name: '',
  discount: 0,
  discountType: 'PERCENT' as string,
  minOrder: 0,
  maxDiscount: 0,
  quantity: 1,
  startDate: new Date().toISOString().slice(0, 16),
  endDate: '',
  status: true,
  isPublic: true,
  applicationType: 'ORDER' as string,
  scope: 'ALL' as string,
  targetId: 0,
  targetType: '' as string,
});

const APPLICATION_TYPES = [
  { value: 'ORDER',     label: 'Giảm giá đơn hàng',  icon: <FiShoppingBag /> },
  { value: 'FREE_SHIP', label: 'Giảm phí vận chuyển', icon: <FiTruck /> },
  { value: 'PRODUCT',   label: 'Giảm theo sản phẩm',  icon: <FiTag /> },
];

const SCOPES = [
  { value: 'ALL',           label: 'Tất cả khách hàng' },
  { value: 'NEW_CUSTOMER',  label: 'Khách hàng mới (chưa từng mua)' },
  { value: 'FIRST_ORDER',   label: 'Đơn hàng đầu tiên' },
  { value: 'LOYALTY',       label: 'Khách hàng thân thiết' },
];

const scopeLabel: Record<string, string> = {
  ALL: 'Tất cả', NEW_CUSTOMER: 'Khách mới', FIRST_ORDER: 'Đơn đầu', LOYALTY: 'Thân thiết',
};

const appTypeLabel: Record<string, string> = {
  ORDER: 'Đơn hàng', FREE_SHIP: 'Vận chuyển', PRODUCT: 'Sản phẩm',
};

const AdminVouchers = () => {
  const { showNotification, showConfirm } = useNotification();

  const isExpiredDeletion = (deletedAt?: string) => {
    if (!deletedAt) return false;
    return new Date(deletedAt) < new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  };

  const [vouchers, setVouchers] = useState<AdminVoucher[]>([]);
  const [brands, setBrands] = useState<OptionType[]>([]);
  const [categories, setCategories] = useState<OptionType[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [codeFilter, setCodeFilter] = useState('');
  const [typeTab, setTypeTab] = useState('');
  const [activeTab, setActiveTab] = useState<'active' | 'trash'>('active');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<AdminVoucher | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [activeCount, setActiveCount] = useState(0);
  const [trashCount, setTrashCount] = useState(0);

  useEffect(() => {
    axiosClient.get('/brands').then(r => setBrands(r.data || []));
    axiosClient.get('/categories').then(r => setCategories(r.data || []));
  }, []);

  const fetchVouchers = async () => {
    setLoading(true);
    try {
      const params: any = { page, size: 10 };
      if (codeFilter) params.code = codeFilter;
      if (typeTab) params.applicationType = typeTab;
      const endpoint = activeTab === 'active' ? '/admin/vouchers' : '/admin/vouchers/trash';
      const res = await axiosClient.get(endpoint, { params });
      setVouchers(res.data.content || []);
      setTotalPages(res.data.totalPages || 0);

      const countParams = { ...params };
      delete countParams.page;
      delete countParams.size;
      const [activeCountRes, trashCountRes] = await Promise.all([
        axiosClient.get('/admin/vouchers', { params: { ...countParams, page: 0, size: 1 } }),
        axiosClient.get('/admin/vouchers/trash', { params: { ...countParams, page: 0, size: 1 } })
      ]);
      setActiveCount(activeCountRes.data.totalElements || 0);
      setTrashCount(trashCountRes.data.totalElements || 0);
    } catch (err: any) {
      showNotification('error', err.response?.data?.message || 'Lỗi tải voucher');
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchVouchers(); }, [page, typeTab, activeTab]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchVouchers();
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowModal(true);
  };

  const openEdit = (v: AdminVoucher) => {
    setEditing(v);
    setForm({
      code: v.code,
      name: v.name || '',
      discount: v.discount,
      discountType: v.discountType,
      minOrder: v.minOrder,
      maxDiscount: v.maxDiscount,
      quantity: v.quantity,
      startDate: v.startDate ? v.startDate.slice(0, 16) : '',
      endDate: v.endDate ? v.endDate.slice(0, 16) : '',
      status: v.status,
      isPublic: v.isPublic ?? true,
      applicationType: v.applicationType || 'ORDER',
      scope: v.scope || 'ALL',
      targetId: v.targetId || 0,
      targetType: v.targetType || '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.code.trim()) { showNotification('error', 'Mã voucher không được để trống'); return; }
    if (!form.name.trim()) { showNotification('error', 'Tên voucher không được để trống'); return; }
    if (form.discount <= 0) { showNotification('error', 'Giá trị giảm phải lớn hơn 0'); return; }
    if (form.discountType === 'PERCENT' && form.discount > 100) { showNotification('error', 'Giảm % không được vượt quá 100%'); return; }
    if (!form.endDate) { showNotification('error', 'Vui lòng chọn ngày kết thúc'); return; }
    if (form.applicationType === 'PRODUCT' && !form.targetId) { showNotification('error', 'Vui lòng chọn thương hiệu hoặc danh mục'); return; }

    setSaving(true);
    try {
      const payload = {
        ...form,
        startDate: form.startDate.length === 16 ? `${form.startDate}:00` : form.startDate,
        endDate: form.endDate ? (form.endDate.length === 16 ? `${form.endDate}:00` : form.endDate) : null,
        code: form.code.toUpperCase().trim(),
        targetId: form.targetId || null,
        targetType: form.targetType || null,
      };
      if (editing) {
        await axiosClient.put(`/admin/vouchers/${editing.id}`, payload);
        showNotification('success', 'Cập nhật voucher thành công');
      } else {
        await axiosClient.post('/admin/vouchers', payload);
        showNotification('success', 'Tạo voucher thành công');
      }
      setShowModal(false);
      fetchVouchers();
    } catch (err: any) {
      showNotification('error', err.response?.data?.message || err.response?.data || 'Lỗi lưu voucher');
    } finally { setSaving(false); }
  };

  const handleDelete = (id: number) => {
    showConfirm({
      title: 'Vô hiệu hóa voucher',
      message: 'Bạn có chắc muốn vô hiệu hóa voucher này?',
      confirmText: 'Vô hiệu hóa',
      onConfirm: async () => {
        try {
          await axiosClient.delete(`/admin/vouchers/${id}`);
          showNotification('success', 'Vô hiệu hóa voucher thành công');
          fetchVouchers();
        } catch (err: any) { showNotification('error', err.response?.data || 'Lỗi'); }
      },
    });
  };

  const handleRestore = async (id: number) => {
    try {
      await axiosClient.put(`/admin/vouchers/${id}/restore`);
      showNotification('success', 'Khôi phục voucher thành công');
      fetchVouchers();
    } catch (err: any) { showNotification('error', err.response?.data || 'Lỗi'); }
  };

  const handleHardDelete = (id: number) => {
    showConfirm({
      title: 'Xóa vĩnh viễn Voucher',
      message: 'Hành động này không thể hoàn tác! Bạn có chắc muốn xóa vĩnh viễn voucher này ra khỏi hệ thống?',
      confirmText: 'Xóa vĩnh viễn',
      onConfirm: async () => {
        try {
          await axiosClient.delete(`/admin/vouchers/${id}/hard-delete`);
          showNotification('success', 'Xóa vĩnh viễn voucher thành công');
          fetchVouchers();
        } catch (err: any) {
          showNotification('error', err.response?.data?.message || err.response?.data || 'Lỗi');
        }
      },
    });
  };

  const f = (field: string) => (e: any) => {
    if (e.target.type === 'number') {
      const num = e.target.value === '' ? 0 : Number(e.target.value);
      setForm(prev => ({ ...prev, [field]: num }));
      if (e.target.value !== num.toString()) e.target.value = num.toString();
    } else {
      setForm(prev => ({ ...prev, [field]: e.target.value }));
    }
  };

  const getVoucherStatus = (v: AdminVoucher) => {
    if (!v.status) return { label: 'Vô hiệu', cls: 'status-danger' };
    const now = new Date();
    if (v.startDate && new Date(v.startDate) > now) return { label: 'Chưa bắt đầu', cls: 'status-warning' };
    if (v.endDate && new Date(v.endDate) < now) return { label: 'Hết hạn', cls: 'status-danger' };
    if (v.quantity !== null && v.used >= v.quantity) return { label: 'Hết lượt', cls: 'status-danger' };
    return { label: 'Đang dùng', cls: 'status-success' };
  };

  const appTypeIcon: Record<string, React.ReactNode> = {
    ORDER: <FiShoppingBag />, FREE_SHIP: <FiTruck />, PRODUCT: <FiTag />,
  };

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Voucher</h1>
          <p className="page-subtitle">Tạo và quản lý các mã giảm giá, khuyến mãi</p>
        </div>
      </div>

      {}
      <div className="admin-tabs">
        <button className={activeTab === 'active' ? 'active' : ''} onClick={() => { setActiveTab('active'); setPage(0); }}>
          Đang áp dụng <span className="tab-count">{activeCount}</span>
        </button>
        <button className={activeTab === 'trash' ? 'active' : ''} onClick={() => { setActiveTab('trash'); setPage(0); }}>
          Đã vô hiệu hóa <span className="tab-count">{trashCount}</span>
        </button>
      </div>

      {}
      <div className="admin-sub-tabs">
        {[{ value: '', label: 'Tất cả', icon: <FiGrid /> }, ...APPLICATION_TYPES].map(t => (
          <button
            key={t.value}
            className={typeTab === t.value ? 'active' : ''}
            onClick={() => { setTypeTab(t.value); setPage(0); }}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {}
      <div className="admin-filters">
        <form onSubmit={handleSearch} className="search-bar">
          <input value={codeFilter} onChange={e => setCodeFilter(e.target.value)} placeholder="Tìm theo mã voucher..." />
          <button type="submit"><FiSearch /></button>
        </form>
        {activeTab === 'active' && (
          <button className="btn-add-product" onClick={openCreate}>
            <FiPlus /> Thêm voucher
          </button>
        )}
      </div>

      {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Voucher</th>
                <th>Loại</th>
                <th>Giảm giá</th>
                <th>Điều kiện</th>
                <th>Sử dụng</th>
                <th>Thời hạn</th>
                {activeTab === 'trash' && <th>Ngày xóa</th>}
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {vouchers.map(v => {
                const status = getVoucherStatus(v);
                return (
                  <tr key={v.id}>
                    <td>
                      <div className="adminvouchers-auto-178">
                        <code className="voucher-code">{v.code}</code>
                        <span className="adminvouchers-auto-179">{v.name || '—'}</span>
                        <span className="adminvouchers-auto-180">
                          {scopeLabel[v.scope] || v.scope}
                          {v.targetName ? ` · ${v.targetName}` : ''}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`discount-type-badge ${(v.applicationType || '').toLowerCase()} adminvouchers-auto-181`}>
                        {appTypeIcon[v.applicationType]}
                        {appTypeLabel[v.applicationType] || v.applicationType}
                      </span>
                    </td>
                    <td className="price-cell">
                      <div className="adminvouchers-auto-182">
                        {v.discountType === 'PERCENT' ? `${v.discount}%` : `${v.discount?.toLocaleString('vi-VN')}đ`}
                      </div>
                      {v.maxDiscount > 0 && (
                        <div className="adminvouchers-auto-183">Tối đa {v.maxDiscount.toLocaleString('vi-VN')}đ</div>
                      )}
                    </td>
                    <td>
                      <div className="adminvouchers-auto-184">
                        {v.minOrder > 0 ? (
                          <span>Đơn từ <strong>{v.minOrder.toLocaleString('vi-VN')}đ</strong></span>
                        ) : <span className="adminvouchers-auto-185">Không giới hạn</span>}
                      </div>
                    </td>
                    <td>
                      <div className="adminvouchers-auto-186">
                        <div className="adminvouchers-auto-187">{v.used}</div>
                        <div className="adminvouchers-auto-188">/ {v.quantity ?? '∞'}</div>
                      </div>
                    </td>
                    <td className="adminvouchers-auto-189">
                      <div>{fmtDateOnly(v.startDate)}</div>
                      <div className="adminvouchers-auto-190">
                        <FiArrowRight /> {fmtDateOnly(v.endDate)}
                      </div>
                    </td>
                    {activeTab === 'trash' && (
                      <td className="adminvouchers-auto-191">
                        {fmtDate(v.deletedAt)}
                        {isExpiredDeletion(v.deletedAt) && (
                          <div className="adminvouchers-auto-192">
                            <FiAlertTriangle /> Hết hạn khôi phục
                          </div>
                        )}
                      </td>
                    )}
                    <td>
                      <span className={`status-badge ${status.cls}`}>{status.label}</span>
                    </td>
                    <td>
                      <div className="action-btns">
                        {activeTab === 'active' ? (
                          <>
                            <button className="btn-icon-edit" onClick={() => openEdit(v)} title="Sửa"><FiEdit2 /></button>
                            <button className="btn-icon-del" onClick={() => handleDelete(v.id)} title="Vô hiệu hóa"><FiTrash2 /></button>
                          </>
                        ) : (
                          <>
                            <button
                              className="btn-icon-restore"
                              onClick={() => handleRestore(v.id)}
                              disabled={isExpiredDeletion(v.deletedAt)}
                              title={isExpiredDeletion(v.deletedAt) ? 'Đã xóa quá 7 ngày' : 'Khôi phục'}
                              style={{ color: isExpiredDeletion(v.deletedAt) ? '#9ca3af' : '#10b981', display: 'flex', alignItems: 'center', gap: 4, cursor: isExpiredDeletion(v.deletedAt) ? 'not-allowed' : 'pointer' }}
                            >
                              <FiRefreshCw /> Khôi phục
                            </button>
                            <button
                              className="btn-hard-delete adminvouchers-auto-193"
                              onClick={() => handleHardDelete(v.id)}
                              title="Xóa vĩnh viễn"
                            >
                              <FiTrash2 /> Xóa vĩnh viễn
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {vouchers.length === 0 && (
                <tr>
                  <td colSpan={9} className="adminvouchers-auto-194">
                    Chưa có voucher nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="admin-pagination">
          <button disabled={page === 0} onClick={() => setPage(p => p - 1)}><FiChevronLeft /></button>
          <span>Trang {page + 1} / {totalPages}</span>
          <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}><FiChevronRight /></button>
        </div>
      )}

      {}
      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal admin-modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? 'Sửa Voucher' : 'Tạo Voucher mới'}</h2>
              <button onClick={() => setShowModal(false)}><FiX /></button>
            </div>
            <div className="modal-body modal-scroll">

              {}
              <div className="admin-form-group adminvouchers-auto-195">
                <label>Loại voucher *</label>
                <div className="adminvouchers-auto-196">
                  {APPLICATION_TYPES.map(t => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, applicationType: t.value, targetId: 0, targetType: '' }))}
                      style={{
                        flex: 1, padding: '10px 8px', borderRadius: 8, cursor: 'pointer',
                        border: `2px solid ${form.applicationType === t.value ? '#3b82f6' : '#e2e8f0'}`,
                        background: form.applicationType === t.value ? '#eff6ff' : '#fff',
                        color: form.applicationType === t.value ? '#2563eb' : '#64748b',
                        fontWeight: 600, fontSize: 13, display: 'flex', flexDirection: 'column',
                        alignItems: 'center', gap: 4, transition: 'all 0.15s',
                      }}
                    >
                      <span className="adminvouchers-auto-197">{t.icon}</span>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-grid-2">
                {}
                <div className="admin-form-group adminvouchers-auto-198">
                  <label>Tên voucher *</label>
                  <input value={form.name} onChange={f('name')} placeholder="VD: Khuyến mãi 5/5, Ưu đãi hè 2026..." />
                </div>

                {}
                <div className="admin-form-group">
                  <label>Mã voucher *</label>
                  <input value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))}
                    placeholder="VD: SALE20, FREESHIP50..." className="adminvouchers-auto-199" />
                </div>

                {}
                <div className="admin-form-group">
                  <label>Phạm vi áp dụng</label>
                  <select value={form.scope} onChange={f('scope')}>
                    {SCOPES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>

                {}
                {form.applicationType === 'PRODUCT' && (
                  <>
                    <div className="admin-form-group">
                      <label>Áp dụng cho *</label>
                      <select value={form.targetType} onChange={e => setForm(p => ({ ...p, targetType: e.target.value, targetId: 0 }))}>
                        <option value="">-- Chọn loại --</option>
                        <option value="BRAND">Thương hiệu</option>
                        <option value="CATEGORY">Danh mục</option>
                      </select>
                    </div>
                    {form.targetType && (
                      <div className="admin-form-group">
                        <label>{form.targetType === 'BRAND' ? 'Thương hiệu' : 'Danh mục'} *</label>
                        <select value={form.targetId} onChange={f('targetId')}>
                          <option value={0}>-- Chọn --</option>
                          {(form.targetType === 'BRAND' ? brands : categories).map(item => (
                            <option key={item.id} value={item.id}>{item.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </>
                )}

                {}
                <div className="admin-form-group">
                  <label>Loại giảm giá</label>
                  <select value={form.discountType} onChange={f('discountType')}>
                    <option value="PERCENT">Phần trăm (%)</option>
                    <option value="FIXED">Số tiền cố định (đ)</option>
                  </select>
                </div>

                {}
                <div className="admin-form-group">
                  <label>Giá trị giảm {form.discountType === 'PERCENT' ? '(%)' : '(đ)'} *</label>
                  <input type="number" value={form.discount} onChange={f('discount')} min={0}
                    max={form.discountType === 'PERCENT' ? 100 : undefined}
                    placeholder={form.discountType === 'PERCENT' ? '10' : '50000'} />
                </div>

                {}
                <div className="admin-form-group">
                  <label>Đơn tối thiểu (đ)</label>
                  <input type="number" value={form.minOrder} onChange={f('minOrder')} min={0} placeholder="0 = không giới hạn" />
                </div>

                {}
                {form.discountType === 'PERCENT' && (
                  <div className="admin-form-group">
                    <label>Giảm tối đa (đ)</label>
                    <input type="number" value={form.maxDiscount} onChange={f('maxDiscount')} min={0} placeholder="0 = không giới hạn" />
                  </div>
                )}

                {}
                <div className="admin-form-group">
                  <label>Số lượng phát hành</label>
                  <input type="number" value={form.quantity} onChange={f('quantity')} min={1} />
                </div>

                {}
                <div className="admin-form-group">
                  <label>Ngày bắt đầu (= ngày tạo)</label>
                  <input type="datetime-local" value={form.startDate} onChange={f('startDate')} />
                </div>

                {}
                <div className="admin-form-group">
                  <label>Ngày kết thúc *</label>
                  <input type="datetime-local" value={form.endDate} onChange={f('endDate')} min={form.startDate} />
                </div>

                {}
                <div className="admin-form-group adminvouchers-auto-200">
                  <label className="checkbox-label">
                    <input type="checkbox" checked={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.checked }))} />
                    <span>Đang hoạt động</span>
                  </label>
                  <label className="checkbox-label">
                    <input type="checkbox" checked={form.isPublic} onChange={e => setForm(p => ({ ...p, isPublic: e.target.checked }))} />
                    <span>Hiển thị công khai cho khách</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setShowModal(false)}>Hủy</button>
              <button className="btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Đang lưu...' : <><FiCheck /> Lưu voucher</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminVouchers;
