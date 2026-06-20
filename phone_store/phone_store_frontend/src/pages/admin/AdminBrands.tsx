import '../../styles/admin/AdminBrands.css';
import { useEffect, useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import { FiPlus, FiEdit2, FiTrash2, FiX, FiCheck } from 'react-icons/fi';
import type { AdminBrand } from '../../types/admin';
import ImageUploader from '../../components/admin/ImageUploader';
import '../../styles/admin/AdminTable.css';
import { useNotification } from '../../context/NotificationContext';

const emptyForm = (): { name: string; logo: string } => ({ name: '', logo: '' });

const AdminBrands = () => {
  const { showNotification, showConfirm } = useNotification();
  const [brands, setBrands] = useState<AdminBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<AdminBrand | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const fetchBrands = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/admin/brands');
      setBrands(res.data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchBrands(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowModal(true);
  };

  const openEdit = (b: AdminBrand) => {
    setEditing(b);
    setForm({ name: b.name, logo: b.logo || '' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      showNotification('error', 'Tên thương hiệu không được để trống');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await axiosClient.put(`/admin/brands/${editing.id}`, form);
        showNotification('success', 'Cập nhật thương hiệu thành công');
      } else {
        await axiosClient.post('/admin/brands', form);
        showNotification('success', 'Thêm thương hiệu thành công');
      }
      setShowModal(false);
      fetchBrands();
    } catch (err: any) {
      showNotification('error', err.response?.data || 'Lỗi lưu thương hiệu');
    } finally { setSaving(false); }
  };

  const handleDelete = (id: number, name: string) => {
    showConfirm({
      title: 'Xóa thương hiệu',
      message: `Bạn có chắc muốn xóa thương hiệu "${name}"? Thao tác này có thể ảnh hưởng đến các sản phẩm liên quan.`,
      confirmText: 'Xóa',
      onConfirm: async () => {
        try {
          await axiosClient.delete(`/admin/brands/${id}`);
          showNotification('success', 'Xóa thương hiệu thành công');
          fetchBrands();
        } catch (err: any) {
          showNotification('error', err.response?.data || 'Xóa thất bại. Có thể thương hiệu đang được dùng bởi sản phẩm.');
        }
      },
    });
  };

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Thương hiệu</h1>
          <p className="page-subtitle">Thêm, sửa, xóa thương hiệu sản phẩm</p>
        </div>
        <button className="btn-add-product adminbrands-auto-57" onClick={openCreate}>
          <FiPlus /> Thêm thương hiệu
        </button>
      </div>

      {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Logo</th>
                <th>Tên thương hiệu</th>
                <th>ID</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {brands.map(b => (
                <tr key={b.id}>
                  <td>
                    {b.logo ? (
                      <img src={b.logo} alt={b.name}
                        className="adminbrands-auto-58"
                        onError={e => { e.currentTarget.src = 'https://placehold.co/48x48?text=?'; }}
                      />
                    ) : (
                      <div className="adminbrands-auto-59">
                        {b.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </td>
                  <td><strong>{b.name}</strong></td>
                  <td className="adminbrands-auto-60">#{b.id}</td>
                  <td>
                    <div className="action-btns">
                      <button className="btn-icon-edit" onClick={() => openEdit(b)} title="Sửa"><FiEdit2 /></button>
                      <button className="btn-icon-del" onClick={() => handleDelete(b.id, b.name)} title="Xóa"><FiTrash2 /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {brands.length === 0 && (
                <tr>
                  <td colSpan={4} className="adminbrands-auto-61">Chưa có thương hiệu nào.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal adminbrands-auto-62" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? 'Sửa thương hiệu' : 'Thêm thương hiệu mới'}</h2>
              <button onClick={() => setShowModal(false)}><FiX /></button>
            </div>
            <div className="modal-body">
              <div className="admin-form-group">
                <label>Tên thương hiệu *</label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="VD: Apple, Samsung, Xiaomi..."
                  autoFocus
                />
              </div>
              <div className="admin-form-group adminbrands-auto-63">
                <label>Logo thương hiệu</label>
                <ImageUploader
                  value={form.logo}
                  onChange={url => setForm(f => ({ ...f, logo: url }))}
                  placeholder="URL logo hoặc chọn file..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setShowModal(false)}>Hủy</button>
              <button className="btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Đang lưu...' : <><FiCheck /> Lưu</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBrands;
