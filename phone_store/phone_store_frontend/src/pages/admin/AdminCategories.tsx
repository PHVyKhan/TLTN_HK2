import '../../styles/admin/AdminCategories.css';
import { useEffect, useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import { FiPlus, FiEdit2, FiTrash2, FiX, FiCheck } from 'react-icons/fi';
import type { AdminCategory } from '../../types/admin';
import '../../styles/admin/AdminTable.css';
import { useNotification } from '../../context/NotificationContext';

const AdminCategories = () => {
  const { showNotification, showConfirm } = useNotification();
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [formName, setFormName] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/admin/categories');
      setCategories(res.data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchCategories(); }, []);

  const openCreate = () => {
    setEditing(null);
    setFormName('');
    setShowModal(true);
  };

  const openEdit = (c: AdminCategory) => {
    setEditing(c);
    setFormName(c.name);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) {
      showNotification('error', 'Tên danh mục không được để trống');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await axiosClient.put(`/admin/categories/${editing.id}`, { name: formName });
        showNotification('success', 'Cập nhật danh mục thành công');
      } else {
        await axiosClient.post('/admin/categories', { name: formName });
        showNotification('success', 'Thêm danh mục thành công');
      }
      setShowModal(false);
      fetchCategories();
    } catch (err: any) {
      showNotification('error', err.response?.data || 'Lỗi lưu danh mục');
    } finally { setSaving(false); }
  };

  const handleDelete = (id: number, name: string) => {
    showConfirm({
      title: 'Xóa danh mục',
      message: `Bạn có chắc muốn xóa danh mục "${name}"? Thao tác này có thể ảnh hưởng đến các sản phẩm liên quan.`,
      confirmText: 'Xóa',
      onConfirm: async () => {
        try {
          await axiosClient.delete(`/admin/categories/${id}`);
          showNotification('success', 'Xóa danh mục thành công');
          fetchCategories();
        } catch (err: any) {
          showNotification('error', err.response?.data || 'Xóa thất bại. Danh mục đang được dùng bởi sản phẩm.');
        }
      },
    });
  };

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Danh mục</h1>
          <p className="page-subtitle">Thêm, sửa, xóa danh mục sản phẩm</p>
        </div>
        <button className="btn-add-product admincategories-auto-64" onClick={openCreate}>
          <FiPlus /> Thêm danh mục
        </button>
      </div>

      {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Tên danh mục</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {categories.map(c => (
                <tr key={c.id}>
                  <td className="admincategories-auto-65">#{c.id}</td>
                  <td>
                    <div className="admincategories-auto-66">
                      <div style={{
                        width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#fff', fontWeight: 700, fontSize: 14, flexShrink: 0
                      }}>
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <strong>{c.name}</strong>
                    </div>
                  </td>
                  <td>
                    <div className="action-btns">
                      <button className="btn-icon-edit" onClick={() => openEdit(c)} title="Sửa"><FiEdit2 /></button>
                      <button className="btn-icon-del" onClick={() => handleDelete(c.id, c.name)} title="Xóa"><FiTrash2 /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {categories.length === 0 && (
                <tr>
                  <td colSpan={3} className="admincategories-auto-67">Chưa có danh mục nào.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal admincategories-auto-68" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? 'Sửa danh mục' : 'Thêm danh mục mới'}</h2>
              <button onClick={() => setShowModal(false)}><FiX /></button>
            </div>
            <div className="modal-body">
              <div className="admin-form-group">
                <label>Tên danh mục *</label>
                <input
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  placeholder="VD: Điện thoại, Máy tính bảng, Phụ kiện..."
                  autoFocus
                  onKeyDown={e => { if (e.key === 'Enter') handleSave(); }}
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

export default AdminCategories;
