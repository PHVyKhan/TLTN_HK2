import '../../styles/admin/AdminActivityLog.css';
﻿import { useEffect, useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import { FiSearch, FiChevronLeft, FiChevronRight, FiEye } from 'react-icons/fi';
import type { ActivityLog, ActionType, ModuleType } from '../../types/admin';
import '../../styles/admin/AdminTable.css';
import { useNotification } from '../../context/NotificationContext';

const AdminActivityLog = () => {
  const { showNotification } = useNotification();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [staffName, setStaffName] = useState('');
  const [actionType, setActionType] = useState('');
  const [moduleType, setModuleType] = useState('');

  const [actionTypes, setActionTypes] = useState<ActionType[]>([]);
  const [moduleTypes, setModuleTypes] = useState<ModuleType[]>([]);

  const [showDetail, setShowDetail] = useState(false);
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);

  const fetchActionTypes = async () => {
    try {
      const res = await axiosClient.get('/admin/activity-logs/action-types');
      const types = res.data
        .map((action: string) => ({
          name: action,
          label: getActionLabel(action),
        }));
      setActionTypes(types);
    } catch (err: any) {
      showNotification('error', err.response?.data || 'Lỗi tải loại hành động');
    }
  };

  const fetchModuleTypes = async () => {
    try {
      const res = await axiosClient.get('/admin/activity-logs/modules');
      const types = res.data.map((module: string) => ({
        name: module,
        label: getModuleLabel(module),
      }));
      setModuleTypes(types);
    } catch (err: any) {
      showNotification('error', err.response?.data || 'Lỗi tải loại module');
    }
  };

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params: any = { page, size: 20 };

      if (staffName) params.staffName = staffName;
      if (actionType) params.action = actionType;
      if (moduleType) params.module = moduleType;

      const res = await axiosClient.get('/admin/activity-logs/filter', { params });
      setLogs(res.data.content || []);
      setTotalPages(res.data.totalPages || 0);
    } catch (err: any) {
      showNotification('error', err.response?.data || 'Lỗi tải nhật ký hoạt động');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActionTypes();
    fetchModuleTypes();
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [page]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchLogs();
  };

  const getActionLabel = (action: string): string => {
    const labels: Record<string, string> = {
      ORDER_STATUS_CHANGE: 'Cập nhật trạng thái đơn',
      ORDER_CANCEL: 'Hủy đơn hàng',
      ORDER_DELETE: 'Xóa đơn hàng',
      VOUCHER_CREATE: 'Tạo voucher',
      VOUCHER_UPDATE: 'Cập nhật voucher',
      VOUCHER_DELETE: 'Xóa voucher',
      PRODUCT_CREATE: 'Tạo sản phẩm',
      PRODUCT_UPDATE: 'Cập nhật sản phẩm',
      PRODUCT_DELETE: 'Xóa sản phẩm',
      PRODUCT_VARIANT_UPDATE: 'Cập nhật biến thể',
      USER_CREATE: 'Tạo người dùng',
      USER_UPDATE: 'Cập nhật người dùng',
      USER_DELETE: 'Xóa người dùng',
      REVIEW_REPLY: 'Trả lời đánh giá',
      REVIEW_HIDE: 'Ẩn đánh giá',
      REVIEW_UNHIDE: 'Hiện đánh giá',
      REVIEW_DELETE: 'Xóa đánh giá',
      REVIEW_RESTORE: 'Khôi phục đánh giá',
      REVIEW_APPROVE: 'Duyệt đánh giá',
    };
    return labels[action] || action;
  };

  const getModuleLabel = (module: string): string => {
    const labels: Record<string, string> = {
      ORDER: 'Đơn hàng',
      VOUCHER: 'Voucher',
      PRODUCT: 'Sản phẩm',
      USER: 'Người dùng',
      REVIEW: 'Đánh giá',
      STAFF: 'Nhân viên',
    };
    return labels[module] || module;
  };

  const getActionColor = (action: string): string => {
    if (action.includes('CREATE') || action.includes('APPROVE') || action.includes('RESTORE') || action.includes('UNHIDE')) return 'success';
    if (action.includes('DELETE') || action.includes('CANCEL') || action.includes('HIDE')) return 'danger';
    if (action.includes('REPLY')) return 'primary';
    if (action.includes('UPDATE') || action.includes('CHANGE')) return 'warning';
    return 'warning';
  };

  const fmtDate = (s: string) =>
    s
      ? new Date(s).toLocaleDateString('vi-VN', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Nhật ký hoạt động</h1>
          <p className="page-subtitle">Xem lịch sử các hành động của nhân viên</p>
        </div>
      </div>

      <div className="admin-filters">
        <form onSubmit={handleSearch} className="search-bar">
          <input
            value={staffName}
            onChange={e => setStaffName(e.target.value)}
            placeholder="Tên nhân viên..."
          />
          <button type="submit">
            <FiSearch />
          </button>
        </form>

        <select value={actionType} onChange={e => setActionType(e.target.value)}>
          <option value="">Tất cả hành động</option>
          {actionTypes.map(at => (
            <option key={at.name} value={at.name}>
              {at.label}
            </option>
          ))}
        </select>

        <select value={moduleType} onChange={e => setModuleType(e.target.value)}>
          <option value="">Tất cả phân hệ</option>
          {moduleTypes.map(mt => (
            <option key={mt.name} value={mt.name}>
              {mt.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Hành động</th>
                <th>Phân hệ</th>
                <th>Đối tượng</th>
                <th>Mô tả</th>
                <th>Thời gian</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="adminactivitylog-auto-30">
                    Không có dữ liệu
                  </td>
                </tr>
              ) : (
                logs.map(log => (
                  <tr key={log.id}>
                    <td>
                      <strong>{log.staffName}</strong>
                    </td>
                    <td>
                      <span
                        className={`status-badge status-${getActionColor(log.action)} adminactivitylog-auto-31`}
                      >
                        {getActionLabel(log.action)}
                      </span>
                    </td>
                    <td>
                      <span className="adminactivitylog-auto-32">{getModuleLabel(log.module)}</span>
                    </td>
                    <td>
                      <code className="adminactivitylog-auto-33">
                        {log.entityCode || `#${log.entityId}`}
                      </code>
                    </td>
                    <td className="adminactivitylog-auto-34">
                      {log.description}
                    </td>
                    <td className="adminactivitylog-auto-35">
                      {fmtDate(log.createdAt)}
                    </td>
                    <td>
                      <button
                        className="btn-icon-view"
                        onClick={() => {
                          setSelectedLog(log);
                          setShowDetail(true);
                        }}
                        title="Xem chi tiết"
                      >
                        <FiEye />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="admin-pagination">
          <button disabled={page === 0} onClick={() => setPage(p => p - 1)}>
            <FiChevronLeft />
          </button>
          <span>
            Trang {page + 1} / {totalPages}
          </span>
          <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>
            <FiChevronRight />
          </button>
        </div>
      )}

      {}
      {showDetail && selectedLog && (
        <div
          className="admin-modal-overlay"
          onClick={() => setShowDetail(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            className="admin-modal"
            onClick={e => e.stopPropagation()}
            style={{
              backgroundColor: 'white',
              borderRadius: '8px',
              padding: '30px',
              maxWidth: '600px',
              width: '90%',
              maxHeight: '80vh',
              overflowY: 'auto',
              boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
            }}
          >
            <h2 className="adminactivitylog-auto-36">
              Chi tiết hoạt động
            </h2>

            <div className="adminactivitylog-auto-37">
              <div>
                <label className="adminactivitylog-auto-38">Nhân viên:</label>
                <p className="adminactivitylog-auto-39">{selectedLog.staffName}</p>
              </div>

              <div>
                <label className="adminactivitylog-auto-40">Hành động:</label>
                <p className="adminactivitylog-auto-41">
                  {getActionLabel(selectedLog.action)}
                </p>
              </div>

              <div>
                <label className="adminactivitylog-auto-42">Phân hệ:</label>
                <p className="adminactivitylog-auto-43">{getModuleLabel(selectedLog.module)}</p>
              </div>

              <div>
                <label className="adminactivitylog-auto-44">Đối tượng:</label>
                <p className="adminactivitylog-auto-45">
                  {selectedLog.entityCode} (ID: {selectedLog.entityId})
                </p>
              </div>

              <div>
                <label className="adminactivitylog-auto-46">Mô tả:</label>
                <p className="adminactivitylog-auto-47">{selectedLog.description}</p>
              </div>

              {selectedLog.oldValue && (
                <div>
                  <label className="adminactivitylog-auto-48">Giá trị cũ:</label>
                  <p
                    className="adminactivitylog-auto-49"
                  >
                    {selectedLog.oldValue}
                  </p>
                </div>
              )}

              {selectedLog.newValue && (
                <div>
                  <label className="adminactivitylog-auto-50">Giá trị mới:</label>
                  <p
                    className="adminactivitylog-auto-51"
                  >
                    {selectedLog.newValue}
                  </p>
                </div>
              )}

              <div>
                <label className="adminactivitylog-auto-52">Thời gian:</label>
                <p className="adminactivitylog-auto-53">{fmtDate(selectedLog.createdAt)}</p>
              </div>

              {selectedLog.ipAddress && (
                <div>
                  <label className="adminactivitylog-auto-54">Địa chỉ IP:</label>
                  <p className="adminactivitylog-auto-55">
                    {selectedLog.ipAddress}
                  </p>
                </div>
              )}
            </div>

            <button
              onClick={() => setShowDetail(false)}
              className="adminactivitylog-auto-56"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminActivityLog;
