import { useEffect, useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import { FiSearch, FiEye, FiToggleLeft, FiToggleRight, FiChevronLeft, FiChevronRight, FiX } from 'react-icons/fi';
import type { AdminUser } from '../../types/admin';
import '../../styles/admin/AdminTable.css';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';

const AdminUsers = () => {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [enabled, setEnabled] = useState('');
  const [detail, setDetail] = useState<AdminUser | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const filter: any = { role: 'USER' };
      if (keyword) filter.keyword = keyword;
      if (enabled !== '') filter.enabled = enabled === 'true';
      const res = await axiosClient.post(`/admin/users/filter?page=${page}&size=10`, filter);
      setUsers(res.data.content || []);
      setTotalPages(res.data.totalPages || 0);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, [page, enabled]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); setPage(0); fetchUsers(); };

  const handleToggle = async (id: number) => {
    if (id === user?.id) return;
    try {
      await axiosClient.put(`/admin/users/${id}/toggle-status`);
      showNotification('success', 'Cập nhật trạng thái tài khoản thành công');
      fetchUsers();
    } catch (err: any) { showNotification('error', err.response?.data || 'Lỗi'); }
  };

  const openDetail = async (id: number) => {
    const res = await axiosClient.get(`/admin/users/${id}`);
    setDetail(res.data);
  };

  const fmt = (v: number) => v?.toLocaleString('vi-VN') + 'đ';
  const fmtDate = (s: string) => s ? new Date(s).toLocaleDateString('vi-VN') : '';
  const genderLabel: Record<string, string> = { MALE: 'Nam', FEMALE: 'Nữ', OTHER: 'Khác' };

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý khách hàng</h1>
          <p className="page-subtitle">Xem thông tin và quản lý trạng thái khách hàng</p>
        </div>
      </div>

      <div className="admin-filters">
        <form onSubmit={handleSearch} className="search-bar">
          <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Tìm theo tên, email, SĐT" />
          <button type="submit"><FiSearch /></button>
        </form>
        <select value={enabled} onChange={e => { setEnabled(e.target.value); setPage(0); }}>
          <option value="">Tất cả trạng thái</option>
          <option value="true">Đang hoạt động</option>
          <option value="false">Bị khóa</option>
        </select>
      </div>

      {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Khách hàng</th>
                <th>SĐT</th>
                <th>Vai trò</th>
                <th>Đơn hàng</th>
                <th>Đã chi</th>
                <th>Ngày tạo</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => {
                const isSelf = u.id === user?.id;
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="customer-cell">
                        <div>
                          <div className="customer-name">{u.fullName} {isSelf && <span className="text-muted">(Tôi)</span>}</div>
                          <div className="text-muted text-sm">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{u.phone || '—'}</td>
                    <td><span className={`role-badge role-${u.roleName?.toLowerCase()}`}>{u.roleName}</span></td>
                    <td>{u.totalOrders}</td>
                    <td className="price-cell">{fmt(u.totalSpent)}</td>
                    <td className="text-sm">{fmtDate(u.createdAt)}</td>
                    <td>
                      <span className={`status-badge ${u.enabled ? 'status-success' : 'status-danger'}`}>
                        {u.enabled ? 'Hoạt động' : 'Bị khóa'}
                      </span>
                    </td>
                    <td>
                      <div className="action-btns">
                        <button className="btn-icon-view" onClick={() => openDetail(u.id)} title="Xem chi tiết"><FiEye /></button>
                        <button
                          className={u.enabled ? 'btn-icon-del' : 'btn-icon-edit'}
                          onClick={() => handleToggle(u.id)}
                          disabled={isSelf}
                          style={isSelf ? { opacity: 0.4, cursor: 'not-allowed' } : {}}
                          title={isSelf ? 'Không thể tự khóa chính mình' : (u.enabled ? 'Khóa tài khoản' : 'Mở khóa')}
                        >
                          {u.enabled ? <FiToggleRight /> : <FiToggleLeft />}
                        </button>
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

      {detail && (
        <div className="admin-modal-overlay" onClick={() => setDetail(null)}>
          <div className="admin-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Thông tin khách hàng</h2>
              <button onClick={() => setDetail(null)}><FiX /></button>
            </div>
            <div className="modal-body">
              <div className="user-detail-grid">
                <div className="user-detail-avatar">{detail.fullName?.charAt(0).toUpperCase()}</div>
                <div className="user-detail-info">
                  <h3>{detail.fullName}</h3>
                  <p className="text-muted">{detail.email}</p>
                </div>
              </div>
              <div className="info-rows">
                <div className="info-row"><span>Số điện thoại:</span><strong>{detail.phone || '—'}</strong></div>
                <div className="info-row"><span>Địa chỉ:</span><strong>{detail.address || '—'}</strong></div>
                <div className="info-row"><span>Giới tính:</span><strong>{genderLabel[detail.gender] || '—'}</strong></div>
                <div className="info-row"><span>Ngày sinh:</span><strong>{detail.birthDate ? new Date(detail.birthDate).toLocaleDateString('vi-VN') : '—'}</strong></div>
                <div className="info-row"><span>Ngày tạo:</span><strong>{fmtDate(detail.createdAt)}</strong></div>
                <div className="info-row"><span>Tổng đơn hàng:</span><strong>{detail.totalOrders}</strong></div>
                <div className="info-row"><span>Tổng chi tiêu:</span><strong className="price-cell">{fmt(detail.totalSpent)}</strong></div>
                <div className="info-row"><span>Trạng thái:</span>
                  <span className={`status-badge ${detail.enabled ? 'status-success' : 'status-danger'}`}>
                    {detail.enabled ? 'Hoạt động' : 'Bị khóa'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
