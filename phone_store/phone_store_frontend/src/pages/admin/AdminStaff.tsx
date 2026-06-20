import '../../styles/admin/AdminStaff.css';
﻿import { useEffect, useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import { FiSearch, FiPlus, FiEdit2, FiTrash2, FiToggleLeft, FiToggleRight, FiChevronLeft, FiChevronRight, FiX, FiCheck, FiRefreshCw, FiAlertTriangle } from 'react-icons/fi';
import type { AdminStaffMember, AdminRole } from '../../types/admin';
import '../../styles/admin/AdminTable.css';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';

const roleNameVi: Record<string, string> = {
  ADMIN: 'Quản trị viên', SALES_STAFF: 'Nhân viên bán hàng',
  WAREHOUSE_MANAGER: 'Quản lý kho', SUPPORT_STAFF: 'Hỗ trợ khách hàng',
};

const emptyForm = () => ({ email: '', password: '', fullName: '', phone: '', roleId: 0 });

const AdminStaff = () => {
  const { user } = useAuth();
  const { showNotification, showConfirm } = useNotification();

  const isExpired = (deletedAt?: string) => {
    if (!deletedAt) return false;
    return new Date(deletedAt) < new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  };
  const [staff, setStaff] = useState<AdminStaffMember[]>([]);
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [activeTab, setActiveTab] = useState<'active' | 'trash'>('active');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<AdminStaffMember | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    axiosClient.get('/admin/staff/roles').then(r => setRoles(r.data || []));
  }, []);

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const endpoint = activeTab === 'active' ? '/admin/staff' : '/admin/staff/deleted';
      const res = await axiosClient.get(`${endpoint}?page=${page}&size=10${keyword ? `&keyword=${keyword}` : ''}`);
      setStaff(res.data.content || []);
      setTotalPages(res.data.totalPages || 0);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchStaff(); }, [page, activeTab]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchStaff();
  };

  const openCreate = () => { setEditing(null); setForm(emptyForm()); setShowModal(true); };
  const openEdit = (s: AdminStaffMember) => {
    setEditing(s);
    setForm({ email: s.email, password: '', fullName: s.fullName, phone: s.phone || '', roleId: s.roleId });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) {
        await axiosClient.put(`/admin/staff/${editing.id}`, form);
        showNotification('success', 'Cập nhật nhân viên thành công');
      } else {
        await axiosClient.post('/admin/staff', form);
        showNotification('success', 'Thêm nhân viên thành công');
      }
      setShowModal(false);
      fetchStaff();
    } catch (err: any) {
      showNotification('error', err.response?.data || 'Lỗi');
    } finally { setSaving(false); }
  };

  const handleToggle = async (id: number) => {
    if (id === user?.id) return;
    try { await axiosClient.put(`/admin/staff/${id}/toggle-status`); showNotification('success', 'Cập nhật trạng thái nhân viên thành công'); fetchStaff(); }
    catch (err: any) { showNotification('error', err.response?.data || 'Lỗi'); }
  };

  const handleDelete = async (id: number) => {
    if (id === user?.id) return;
    showConfirm({
      title: 'Xóa nhân viên',
      message: 'Bạn có chắc muốn xóa nhân viên này?',
      confirmText: 'Xóa',
      onConfirm: async () => {
        try { await axiosClient.delete(`/admin/staff/${id}`); showNotification('success', 'Xóa nhân viên thành công'); fetchStaff(); }
        catch (err: any) { showNotification('error', err.response?.data || 'Lỗi'); }
      },
    });
  };

  const handleRestore = async (id: number) => {
    try {
      await axiosClient.put(`/admin/staff/${id}/restore`);
      showNotification('success', 'Khôi phục nhân viên thành công');
      fetchStaff();
    } catch (err: any) { showNotification('error', err.response?.data || 'Lỗi'); }
  };

  const f = (field: string) => (e: any) => setForm(prev => ({
    ...prev,
    [field]: field === 'roleId' ? (e.target.value === '' ? 0 : Number(e.target.value)) : e.target.value
  }));
  const fmtDate = (s: string) => s ? new Date(s).toLocaleDateString('vi-VN') : '';

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Nhân viên</h1>
          <p className="page-subtitle">Thêm và quản lý tài khoản nhân viên</p>
        </div>
      </div>

      <div className="admin-tabs">
        <button className={activeTab === 'active' ? 'active' : ''} onClick={() => { setActiveTab('active'); setPage(0); }}>Đang hoạt động</button>
        <button className={activeTab === 'trash' ? 'active' : ''} onClick={() => { setActiveTab('trash'); setPage(0); }}>Thùng rác</button>
      </div>

      <div className="admin-filters">
        <form onSubmit={handleSearch} className="search-bar">
          <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Tìm theo tên, email, SĐT..." />
          <button type="submit"><FiSearch /></button>
        </form>
        {activeTab === 'active' && (
          <button className="btn-primary" onClick={openCreate}><FiPlus /> Thêm nhân viên</button>
        )}
      </div>

      {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>SĐT</th>
                <th>Vai trò</th>
                <th>Ngày tạo</th>
                {activeTab === 'trash' && <th>Ngày xóa</th>}
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {staff.map(s => {
                const isSelf = s.id === user?.id;
                return (
                  <tr key={s.id}>
                    <td>
                      <div className="customer-cell">
                        <div>
                          <div className="customer-name">{s.fullName} {isSelf && <span className="text-muted">(Tôi)</span>}</div>
                          <div className="text-muted text-sm">{s.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{s.phone || '—'}</td>
                    <td><span className={`role-badge role-${s.roleName?.toLowerCase().replace(/_/g, '-')}`}>{roleNameVi[s.roleName] || s.roleName}</span></td>
                    <td className="text-sm">{fmtDate(s.createdAt)}</td>
                    {activeTab === 'trash' && (
                      <td className="adminstaff-auto-175">
                        {s.deletedAt ? new Date(s.deletedAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                        {isExpired(s.deletedAt) && (
                          <div className="adminstaff-auto-176">
                            <FiAlertTriangle /> Hết hạn khôi phục
                          </div>
                        )}
                      </td>
                    )}
                    <td>
                      {activeTab === 'active' ? (
                        <span className={`status-badge ${s.enabled ? 'status-success' : 'status-danger'}`}>
                          {s.enabled ? 'Hoạt động' : 'Bị khóa'}
                        </span>
                      ) : (
                        <span className="status-badge status-danger">Đã xóa</span>
                      )}
                    </td>
                    <td>
                      <div className="action-btns">
                        {activeTab === 'active' ? (
                          <>
                            <button className="btn-icon-edit" onClick={() => openEdit(s)} title="Sửa"><FiEdit2 /></button>
                            <button
                              className={s.enabled ? 'btn-icon-del' : 'btn-icon-edit'}
                              onClick={() => handleToggle(s.id)}
                              disabled={isSelf}
                              style={isSelf ? { opacity: 0.4, cursor: 'not-allowed' } : {}}
                              title={isSelf ? 'Không thể tự khóa chính mình' : (s.enabled ? 'Khóa' : 'Mở khóa')}
                            >
                              {s.enabled ? <FiToggleRight /> : <FiToggleLeft />}
                            </button>
                            <button
                              className="btn-icon-del"
                              onClick={() => handleDelete(s.id)}
                              disabled={isSelf}
                              style={isSelf ? { opacity: 0.4, cursor: 'not-allowed' } : {}}
                              title={isSelf ? 'Không thể tự xóa chính mình' : 'Xóa'}
                            >
                              <FiTrash2 />
                            </button>
                          </>
                        ) : (
                          <button
                            className="btn-icon-restore"
                            onClick={() => handleRestore(s.id)}
                            disabled={isExpired(s.deletedAt)}
                            title={isExpired(s.deletedAt) ? 'Không thể khôi phục: đã xóa quá 7 ngày' : 'Khôi phục'}
                            style={{ color: isExpired(s.deletedAt) ? '#9ca3af' : '#10b981', display: 'flex', alignItems: 'center', gap: '4px', cursor: isExpired(s.deletedAt) ? 'not-allowed' : 'pointer' }}
                          >
                            <FiRefreshCw /> Khôi phục
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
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

      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? 'Sửa nhân viên' : 'Thêm nhân viên mới'}</h2>
              <button onClick={() => setShowModal(false)}><FiX /></button>
            </div>
            <div className="modal-body">
              <div className="admin-form-group">
                <label>Họ tên *</label>
                <input value={form.fullName} onChange={f('fullName')} placeholder="Nguyễn Văn A" />
              </div>
              <div className="admin-form-group">
                <label>Email *</label>
                <input type="email" value={form.email} onChange={f('email')} placeholder="nhanvien@example.com" disabled={!!editing} />
              </div>
              {!editing && (
                <div className="admin-form-group">
                  <label>Mật khẩu *</label>
                  <input type="password" value={form.password} onChange={f('password')} placeholder="Tối thiểu 6 ký tự" />
                </div>
              )}
              <div className="admin-form-group">
                <label>Số điện thoại</label>
                <input value={form.phone} onChange={f('phone')} placeholder="0901234567" />
              </div>
              <div className="admin-form-group">
                <label>Vai trò *</label>
                <select
                  value={form.roleId}
                  onChange={f('roleId')}
                  disabled={editing?.id === user?.id}
                  style={editing?.id === user?.id ? { backgroundColor: '#f3f4f6', cursor: 'not-allowed' } : {}}
                  title={editing?.id === user?.id ? 'Không thể tự hạ quyền chính mình' : ''}
                >
                  <option value={0}>-- Chọn vai trò --</option>
                  {roles.map(r => (
                    <option key={r.id} value={r.id}>{roleNameVi[r.name] || r.name}</option>
                  ))}
                </select>
                {editing?.id === user?.id && <p className="text-sm text-muted adminstaff-auto-177">* Bạn không thể tự thay đổi vai trò của chính mình.</p>}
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

export default AdminStaff;
