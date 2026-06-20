import '../../styles/admin/AdminPromotionalSettings.css';
import { useState, useEffect } from 'react';
import axiosClient from '../../utils/axiosClient';
import { useNotification } from '../../context/NotificationContext';
import { FiPlus, FiEdit2, FiTrash2, FiCheck, FiX, FiGift, FiZap, FiTag, FiAward, FiStar, FiInfo, FiSliders, FiSearch } from 'react-icons/fi';

interface PromotionalSetting {
  id: number;
  discountPercent: number;
  targetType: string;
  targetId: number | null;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
  description: string;
  updatedAt: string;
  updatedByName: string;
  priority: number;
  quantityLimit: number | null;
  badgeText: string | null;
  badgeColor: string | null;
}

interface Brand {
  id: number;
  name: string;
}

interface Category {
  id: number;
  name: string;
}

const AdminPromotionalSettings = () => {
  const [settings, setSettings] = useState<PromotionalSetting[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [keyword, setKeyword] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const { showNotification, showConfirm } = useNotification();

  const [form, setForm] = useState({
    id: 0,
    discountPercent: 0,
    targetType: 'ALL',
    targetId: '' as string | number,
    startDate: '',
    endDate: '',
    isActive: false,
    description: '',
    priority: 0,
    quantityLimit: '' as string | number,
    badgeText: '',
    badgeColor: '#2563eb'
  });

  const fetchData = async () => {
    try {
      const res = await axiosClient.get('/admin/promotional-settings');
      setSettings(res.data.content || []);
    } catch (error) {
      console.error('Lỗi lấy dữ liệu', error);
      showNotification('error', 'Lỗi tải danh sách khuyến mãi');
    }
  };

  const fetchDependencies = async () => {
    try {
      const bRes = await axiosClient.get('/brands');
      setBrands(bRes.data);
      const cRes = await axiosClient.get('/categories');
      setCategories(cRes.data);
    } catch (error) {
      console.error('Lỗi tải danh mục', error);
    }
  };

  useEffect(() => {
    fetchData();
    fetchDependencies();
  }, []);

  const openAdd = () => {
    setIsEditing(false);
    setForm({
      id: 0,
      discountPercent: 10,
      targetType: 'ALL',
      targetId: '',
      startDate: '',
      endDate: '',
      isActive: true,
      description: '',
      priority: 0,
      quantityLimit: '',
      badgeText: '',
      badgeColor: '#2563eb'
    });
    setShowModal(true);
  };

  const openEdit = (s: PromotionalSetting) => {
    setIsEditing(true);
    setForm({
      id: s.id,
      discountPercent: s.discountPercent,
      targetType: s.targetType || 'ALL',
      targetId: s.targetId || '',
      startDate: s.startDate ? s.startDate.substring(0, 16) : '',
      endDate: s.endDate ? s.endDate.substring(0, 16) : '',
      isActive: s.isActive,
      description: s.description || '',
      priority: s.priority || 0,
      quantityLimit: s.quantityLimit !== null && s.quantityLimit !== undefined ? s.quantityLimit : '',
      badgeText: s.badgeText || '',
      badgeColor: s.badgeColor || '#2563eb'
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (form.discountPercent <= 0 || form.discountPercent >= 100) {
      showNotification('error', 'Phần trăm giảm giá phải từ 1 đến 99');
      return;
    }
    if (form.targetType !== 'ALL' && !form.targetId) {
      showNotification('error', 'Vui lòng chọn ID mục tiêu');
      return;
    }

    const payload = {
      ...form,
      targetId: form.targetType === 'ALL' ? null : Number(form.targetId),
      startDate: form.startDate ? form.startDate + ':00' : null,
      endDate: form.endDate ? form.endDate + ':00' : null,
      priority: Number(form.priority) || 0,
      quantityLimit: form.quantityLimit === '' ? null : Number(form.quantityLimit),
      badgeText: form.badgeText || null,
      badgeColor: form.badgeText ? form.badgeColor : null
    };

    try {
      if (isEditing) {
        await axiosClient.put(`/admin/promotional-settings/${form.id}`, payload);
        showNotification('success', 'Cập nhật thành công');
      } else {
        await axiosClient.post('/admin/promotional-settings', payload);
        showNotification('success', 'Tạo mới thành công');
      }
      setShowModal(false);
      fetchData();
    } catch (error: any) {
      showNotification('error', error.response?.data || 'Có lỗi xảy ra');
    }
  };

  const handleDelete = (id: number) => {
    showConfirm({
      title: 'Xác nhận xóa',
      message: 'Bạn có chắc chắn muốn xóa cài đặt khuyến mãi này?',
      confirmText: 'Xóa',
      cancelText: 'Hủy',
      onConfirm: async () => {
        try {
          await axiosClient.delete(`/admin/promotional-settings/${id}`);
          showNotification('success', 'Xóa thành công');
          fetchData();
        } catch (error) {
          showNotification('error', 'Xóa thất bại');
        }
      }
    });
  };

  const handleActivate = async (id: number) => {
    try {
      await axiosClient.put(`/admin/promotional-settings/${id}/activate`);
      showNotification('success', 'Kích hoạt thành công');
      fetchData();
    } catch (error) {
      showNotification('error', 'Kích hoạt thất bại');
    }
  };

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Cài đặt Khuyến mãi</h1>
          <p className="page-subtitle">Quản lý các chương trình giảm giá tự động</p>
        </div>
      </div>

      <div className="admin-filters">
        <div className="search-bar adminpromotionalsettings-auto-122">
          <input
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
            placeholder="Tìm theo mô tả, ID, nhãn..."
            className="adminpromotionalsettings-auto-123"
          />
          <FiSearch className="adminpromotionalsettings-auto-124" />
        </div>
        <div className="adminpromotionalsettings-auto-125">
          <button className="btn-add-product" onClick={openAdd}>
            <FiPlus /> Thêm mới
          </button>
        </div>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Mục tiêu</th>
              <th>Giảm giá</th>
              <th>Ưu tiên</th>
              <th>Nhãn (Badge)</th>
              <th>Trạng thái</th>
              <th>Thời gian</th>
              <th>Mô tả</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {settings
              .filter(s => {
                if (!keyword) return true;
                const kw = keyword.toLowerCase();
                return (
                  s.description?.toLowerCase().includes(kw) ||
                  s.id.toString().includes(kw) ||
                  s.targetId?.toString().includes(kw) ||
                  s.badgeText?.toLowerCase().includes(kw)
                );
              })
              .length === 0 ? (
              <tr><td colSpan={9} className="adminpromotionalsettings-auto-126">Không có dữ liệu</td></tr>
            ) : (
              settings
                .filter(s => {
                  if (!keyword) return true;
                  const kw = keyword.toLowerCase();
                  return (
                    s.description?.toLowerCase().includes(kw) ||
                    s.id.toString().includes(kw) ||
                    s.targetId?.toString().includes(kw) ||
                    s.badgeText?.toLowerCase().includes(kw)
                  );
                })
                .map(s => (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <td>
                    {s.targetType === 'ALL' && <span className="badge-status delivered">Tất cả sản phẩm</span>}
                    {s.targetType === 'BRAND' && <span className="badge-status confirmed">Thương hiệu #{s.targetId}</span>}
                    {s.targetType === 'CATEGORY' && <span className="badge-status confirmed">Danh mục #{s.targetId}</span>}
                    {s.targetType === 'PRODUCT' && <span className="badge-status processing">Sản phẩm #{s.targetId}</span>}
                  </td>
                  <td><strong className="adminpromotionalsettings-auto-127">{s.discountPercent}%</strong></td>
                  <td>
                    <span className="badge-status adminpromotionalsettings-auto-128">
                      P{s.priority || 0}
                    </span>
                  </td>
                  <td>
                    {s.badgeText ? (
                      <span className="status-badge" style={{
                        color: s.badgeColor || '#2563eb',
                        backgroundColor: (s.badgeColor || '#2563eb') + '1A',
                        border: `1px solid ${(s.badgeColor || '#2563eb')}4D`
                      }}>
                        {s.badgeText}
                      </span>
                    ) : (
                      <span className="adminpromotionalsettings-auto-129">Không có</span>
                    )}
                  </td>
                  <td>
                    {s.isActive ? (
                      <span className="status-badge status-success">Đang chạy</span>
                    ) : (
                      <span className="status-badge status-danger">Tạm ngưng</span>
                    )}
                  </td>
                  <td className="adminpromotionalsettings-auto-130">
                    {s.startDate && <div>Từ: {new Date(s.startDate).toLocaleString('vi-VN')}</div>}
                    {s.endDate && <div>Đến: {new Date(s.endDate).toLocaleString('vi-VN')}</div>}
                  </td>
                  <td>{s.description}</td>
                  <td>
                    <div className="adminpromotionalsettings-auto-131">
                      <button
                        className="btn-icon-edit"
                        onClick={() => openEdit(s)}
                        title="Sửa"
                      >
                        <FiEdit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(s.id)}
                        title="Xóa"
                        className="adminpromotionalsettings-auto-132"
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#ef4444';
                          e.currentTarget.style.color = '#fff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = '#fef2f2';
                          e.currentTarget.style.color = '#ef4444';
                        }}
                      >
                        <FiTrash2 size={14} />
                      </button>
                      {!s.isActive && (
                        <button
                          onClick={() => handleActivate(s.id)}
                          title="Kích hoạt ngay"
                          className="adminpromotionalsettings-auto-133"
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = '#16a34a';
                            e.currentTarget.style.color = '#fff';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = '#f0fdf4';
                            e.currentTarget.style.color = '#16a34a';
                          }}
                        >
                          <FiCheck size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal adminpromotionalsettings-auto-134" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{isEditing ? 'Sửa khuyến mãi' : 'Thêm khuyến mãi'}</h2>
              <button onClick={() => setShowModal(false)}><FiX /></button>
            </div>
            <div className="modal-body">
              <div className="form-grid-2">
                <div className="admin-form-group">
                  <label>Phần trăm giảm giá (%) *</label>
                  <input type="number" min="1" max="99" value={form.discountPercent} onChange={e => setForm({...form, discountPercent: Number(e.target.value)})} />
                </div>
                <div className="admin-form-group">
                  <label>Độ ưu tiên (Priority)</label>
                  <input type="number" min="0" value={form.priority} onChange={e => setForm({...form, priority: Number(e.target.value)})} placeholder="VD: 0, 1, 2 (Cao áp dụng trước)" />
                  <span className="adminpromotionalsettings-auto-135">
                    <FiInfo className="adminpromotionalsettings-auto-136" /> Gợi ý: Sản phẩm (4) &gt; Thương hiệu (3) &gt; Danh mục (2) &gt; Toàn sàn (1).
                  </span>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="admin-form-group">
                  <label>Giới hạn số lượng (Không bắt buộc)</label>
                  <input type="number" min="1" value={form.quantityLimit} onChange={e => setForm({...form, quantityLimit: e.target.value ? Number(e.target.value) : ''})} placeholder="VD: 100, 200..." />
                </div>
                <div className="admin-form-group">
                  <label>Mục tiêu áp dụng *</label>
                  <select value={form.targetType} onChange={e => {
                    const newType = e.target.value;
                    let recommendedPriority = 1;
                    if (newType === 'CATEGORY') recommendedPriority = 2;
                    else if (newType === 'BRAND') recommendedPriority = 3;
                    else if (newType === 'PRODUCT') recommendedPriority = 4;
                    setForm({...form, targetType: newType, targetId: '', priority: recommendedPriority});
                  }}>
                    <option value="ALL">Toàn bộ sản phẩm</option>
                    <option value="BRAND">Theo Thương hiệu</option>
                    <option value="CATEGORY">Theo Danh mục</option>
                    <option value="PRODUCT">Sản phẩm cụ thể</option>
                  </select>
                </div>
              </div>

              {form.targetType !== 'ALL' && (
                <div className="admin-form-group">
                  <label>Chọn ID mục tiêu *</label>
                  {form.targetType === 'BRAND' ? (
                    <select value={form.targetId} onChange={e => setForm({...form, targetId: e.target.value})}>
                      <option value="">-- Chọn thương hiệu --</option>
                      {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  ) : form.targetType === 'CATEGORY' ? (
                    <select value={form.targetId} onChange={e => setForm({...form, targetId: e.target.value})}>
                      <option value="">-- Chọn danh mục --</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  ) : (
                    <input type="number" placeholder="Nhập ID sản phẩm/variant" value={form.targetId} onChange={e => setForm({...form, targetId: e.target.value})} />
                  )}
                </div>
              )}

              <div className="form-grid-2">
                <div className="admin-form-group">
                  <label>Chữ hiển thị trên nhãn (Badge Text)</label>
                  <input type="text" value={form.badgeText} onChange={e => setForm({...form, badgeText: e.target.value})} placeholder="VD: Sieu Sale, Apple Day" />
                </div>
                <div className="admin-form-group">
                  <label>Màu sắc nhãn (Badge Color)</label>
                  <div className="adminpromotionalsettings-auto-137">
                    <input type="color" value={form.badgeColor || '#2563eb'} onChange={e => setForm({...form, badgeColor: e.target.value})} className="adminpromotionalsettings-auto-138" />
                    <input type="text" value={form.badgeColor} onChange={e => setForm({...form, badgeColor: e.target.value})} placeholder="#2563eb" className="adminpromotionalsettings-auto-139" />
                  </div>
                </div>
              </div>

              <div className="admin-form-group">
                <label className="adminpromotionalsettings-auto-140">
                  <FiSliders className="adminpromotionalsettings-auto-141" /> Chọn nhanh nhãn và màu phù hợp:
                </label>
                <div className="adminpromotionalsettings-auto-142">
                  <button type="button" onClick={() => setForm({...form, badgeText: 'Xả kho', badgeColor: '#ef4444'})} className="adminpromotionalsettings-auto-143">
                    <FiGift /> Xả kho
                  </button>
                  <button type="button" onClick={() => setForm({...form, badgeText: 'Sale Hot', badgeColor: '#f97316'})} className="adminpromotionalsettings-auto-144">
                    <FiZap /> Sale Hot
                  </button>
                  <button type="button" onClick={() => setForm({...form, badgeText: 'Brand Day', badgeColor: '#2563eb'})} className="adminpromotionalsettings-auto-145">
                    <FiTag /> Brand Day
                  </button>
                  <button type="button" onClick={() => setForm({...form, badgeText: 'Siêu Sale', badgeColor: '#10b981'})} className="adminpromotionalsettings-auto-146">
                    <FiAward /> Siêu Sale
                  </button>
                  <button type="button" onClick={() => setForm({...form, badgeText: 'Đặc quyền', badgeColor: '#8b5cf6'})} className="adminpromotionalsettings-auto-147">
                    <FiStar /> Đặc quyền
                  </button>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="admin-form-group">
                  <label>Ngày bắt đầu</label>
                  <input type="datetime-local" value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value})} />
                </div>
                <div className="admin-form-group">
                  <label>Ngày kết thúc</label>
                  <input type="datetime-local" value={form.endDate} onChange={e => setForm({...form, endDate: e.target.value})} />
                </div>
              </div>

              <div className="admin-form-group adminpromotionalsettings-auto-148">
                <input type="checkbox" id="isActive" checked={form.isActive} onChange={e => setForm({...form, isActive: e.target.checked})} className="adminpromotionalsettings-auto-149" />
                <label htmlFor="isActive" className="adminpromotionalsettings-auto-150">Kích hoạt ngay</label>
              </div>

              <div className="admin-form-group">
                <label>Mô tả / Ghi chú</label>
                <textarea rows={3} value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="VD: Khuyến mãi mừng ngày lễ..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setShowModal(false)}>Hủy</button>
              <button className="btn-primary" onClick={handleSave}><FiCheck /> Lưu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPromotionalSettings;
