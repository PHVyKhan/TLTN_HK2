import '../../styles/admin/AdminOrders.css';
﻿import { useEffect, useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import { FiSearch, FiEye, FiChevronLeft, FiChevronRight, FiX, FiCheck, FiMessageSquare, FiRefreshCw, FiActivity, FiArrowRight } from 'react-icons/fi';
import type { AdminOrder, AdminOrderDetail } from '../../types/admin';
import '../../styles/admin/AdminTable.css';
import '../../styles/admin/AdminOrders.css';
import { useNotification } from '../../context/NotificationContext';

const ORDER_STATUSES = ['PENDING_PAYMENT', 'PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED', 'RETURNED', 'CANCEL_REQUEST', 'RETURN_REQUEST'];

const statusLabel: Record<string, string> = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  PROCESSING: 'Đã xác nhận',
  SHIPPING: 'Đang giao',
  SHIPPED: 'Đang giao',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
  CANCEL_REQUEST: 'Yêu cầu hủy',
  CANCEL_REQUESTED: 'Yêu cầu hủy',
  RETURN_REQUEST: 'Yêu cầu trả hàng',
  RETURN_REQUESTED: 'Yêu cầu trả hàng',
  RETURNED: 'Đã trả hàng',
};

const paymentStatusLabel: Record<string, string> = {
  PENDING: 'Chờ thanh toán',
  PAID: 'Đã thanh toán',
  FAILED: 'Thanh toán thất bại',
  REFUNDED: 'Đã hoàn tiền VNPay',
  REFUND_FAILED: 'Hoàn tiền thất bại',
};

const returnStatusLabel: Record<string, string> = {
  PENDING: 'Đang chờ duyệt',
  APPROVED: 'Đã chấp nhận',
  REJECTED: 'Đã từ chối',
  NONE: 'Không có',
};

const statusColor: Record<string, string> = {
  PENDING_PAYMENT: 'warning',
  PENDING: 'warning',
  CONFIRMED: 'info',
  PROCESSING: 'info',
  SHIPPING: 'primary',
  SHIPPED: 'primary',
  DELIVERED: 'success',
  CANCELLED: 'danger',
  CANCEL_REQUEST: 'danger',
  CANCEL_REQUESTED: 'danger',
  RETURN_REQUEST: 'orange',
  RETURN_REQUESTED: 'orange',
  RETURNED: 'muted',
};

const AdminOrders = () => {
  const { showNotification } = useNotification();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [detail, setDetail] = useState<AdminOrderDetail | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params: any = { page, size: 10 };
      if (keyword) params.keyword = keyword;
      if (status) params.status = status;
      if (paymentStatus) params.paymentStatus = paymentStatus;

      const res = await axiosClient.get('/admin/orders/filter', { params });
      setOrders(res.data.content || []);
      setTotalPages(res.data.totalPages || 0);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchOrders(); }, [page, status, paymentStatus]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); setPage(0); fetchOrders(); };

  const openDetail = async (id: number) => {
    const res = await axiosClient.get(`/admin/orders/${id}`);
    setDetail(res.data);
    setNewStatus(res.data.orderStatus);
    setStatusNote('');
    setShowDetail(true);
  };

  const handleUpdateStatus = async (overrideStatus?: string) => {
    if (!detail) return;
    const targetStatus = overrideStatus || newStatus;
    setUpdating(true);
    try {
      await axiosClient.put(`/admin/orders/${detail.id}/status?status=${targetStatus}&note=${statusNote}`);
      showNotification('success', 'Cập nhật trạng thái đơn hàng thành công');
      setShowDetail(false);
      fetchOrders();
    } catch (err: any) {
      showNotification('error', err.response?.data || 'Cập nhật thất bại');
    } finally { setUpdating(false); }
  };

  const handleConfirmCancel = async (approve: boolean) => {
    if (!detail) return;
    setUpdating(true);
    try {
      await axiosClient.put(`/admin/orders/${detail.id}/confirm-cancel?approve=${approve}&note=${statusNote}`);
      showNotification('success', approve ? 'Xác nhận hủy đơn thành công' : 'Từ chối hủy đơn thành công');
      setShowDetail(false);
      fetchOrders();
    } catch (err: any) {
      showNotification('error', err.response?.data || 'Xử lý thất bại');
    } finally { setUpdating(false); }
  };

  const handleConfirmReturn = async (approve: boolean) => {
    if (!detail) return;
    setUpdating(true);
    try {
      await axiosClient.put(`/admin/orders/${detail.id}/confirm-return?approve=${approve}&note=${statusNote}`);
      showNotification('success', approve ? 'Xác nhận trả hàng thành công' : 'Từ chối trả hàng thành công');
      setShowDetail(false);
      fetchOrders();
    } catch (err: any) {
      showNotification('error', err.response?.data || 'Xử lý thất bại');
    } finally { setUpdating(false); }
  };

  const fmt = (v: number) => v?.toLocaleString('vi-VN') + 'đ';

  const parseAnyDate = (dateStr: string) => {
    if (!dateStr) return null;
    const parts = dateStr.split(' ');
    if (parts.length === 2 && parts[0].includes('/')) {
      const [d, m, y] = parts[0].split('/');
      const [hr, min, sec] = parts[1].split(':');
      return new Date(Number(y), Number(m) - 1, Number(d), Number(hr) || 0, Number(min) || 0, Number(sec) || 0);
    }
    return new Date(dateStr);
  };

  const fmtDate = (s: string) => {
    const d = parseAnyDate(s);
    if (!d || isNaN(d.getTime())) return '';
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý đơn hàng</h1>
          <p className="page-subtitle">Xem và cập nhật trạng thái đơn hàng</p>
        </div>
      </div>

      <div className="admin-filters">
        <form onSubmit={handleSearch} className="search-bar">
          <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Tìm theo mã đơn, tên" />
          <button type="submit"><FiSearch /></button>
        </form>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(0); }}>
          <option value="">Tất cả trạng thái</option>
          {ORDER_STATUSES.map(s => <option key={s} value={s}>{statusLabel[s]}</option>)}
        </select>
        <select value={paymentStatus} onChange={e => { setPaymentStatus(e.target.value); setPage(0); }}>
          <option value="">Tất cả thanh toán</option>
          <option value="PENDING">Chờ thanh toán</option>
          <option value="PAID">Đã thanh toán</option>
          <option value="FAILED">Thanh toán thất bại</option>
        </select>
      </div>

      {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Khách hàng</th>
                <th>Tổng tiền</th>
                <th>Thanh toán</th>
                <th>Trạng thái</th>
                <th>Ngày đặt</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id}>
                  <td><code className="order-code">{o.orderCode}</code></td>
                  <td>
                    <div className="customer-cell">
                      <div>{o.fullName}</div>
                      <div className="text-muted text-sm">{o.phone}</div>
                    </div>
                  </td>
                  <td className="price-cell">{fmt(o.total)}</td>
                  <td>
                    <span className={`payment-badge ${o.paymentMethod === 'VNPAY' ? 'vnpay' : 'cod'}`}>
                      {o.paymentMethod}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge status-${statusColor[o.orderStatus]}`}>
                      {statusLabel[o.orderStatus] || o.orderStatus}
                    </span>
                  </td>
                  <td className="text-sm">{fmtDate(o.createdAt)}</td>
                  <td>
                    <button className="btn-icon-view" onClick={() => openDetail(o.id)} title="Xem chi tiết"><FiEye /></button>
                  </td>
                </tr>
              ))}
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
      {showDetail && detail && (
        <div className="admin-modal-overlay" onClick={() => setShowDetail(false)}>
          <div className="admin-modal admin-modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Chi tiết đơn hàng #{detail.orderCode}</h2>
              <button onClick={() => setShowDetail(false)}><FiX /></button>
            </div>
            <div className="modal-body modal-scroll">
              <div className="order-detail-grid">
                <div className="order-info-card">
                  <h3>Thông tin khách hàng</h3>
                  <p><strong>Tên:</strong> {detail.fullName}</p>
                  <p><strong>SĐT:</strong> {detail.phone}</p>
                  <p><strong>Thanh toán:</strong> {detail.paymentMethod} ({paymentStatusLabel[detail.paymentStatus] || detail.paymentStatus})</p>
                  <p><strong>Ngày đặt:</strong> {fmtDate(detail.createdAt)}</p>

                  {(detail.orderStatus === 'CANCEL_REQUEST' || detail.orderStatus === 'CANCEL_REQUESTED') && (
                    <div className="admin-order-cancel-box">
                      <strong>Khách hàng yêu cầu hủy đơn</strong>
                      {detail.cancelReason && <p className="admin-order-cancel-reason">Lý do: {detail.cancelReason}</p>}
                    </div>
                  )}

                  {}
                  {(detail.paymentStatus === 'REFUNDED' || detail.paymentStatus === 'REFUND_FAILED') && (
                    <div style={{ marginTop: '12px', padding: '10px', background: detail.paymentStatus === 'REFUNDED' ? '#e8f5e9' : '#fff3e0', borderRadius: '6px', border: `1px solid ${detail.paymentStatus === 'REFUNDED' ? '#a5d6a7' : '#ffcc80'}`, color: detail.paymentStatus === 'REFUNDED' ? '#2e7d32' : '#e65100' }}>
                      <strong>{detail.paymentStatus === 'REFUNDED' ? ' Đã hoàn tiền VNPay thành công' : '️ Hoàn tiền VNPay thất bại'}</strong>
                      {detail.paymentStatus === 'REFUND_FAILED' && (
                        <p className="adminorders-auto-69">Cần liên hệ thủ công với khách hàng để hoàn tiền.</p>
                      )}
                    </div>
                  )}

                  {detail.returnRequested && (
                    <div className="adminorders-auto-70">
                      <h4 className="adminorders-auto-71">
                        <FiRefreshCw /> Yêu cầu trả hàng & hoàn tiền
                      </h4>
                      <p className="adminorders-auto-72"><strong>Lý do:</strong> {detail.returnReason}</p>
                      <p className="adminorders-auto-73"><strong>Trạng thái:</strong> {returnStatusLabel[detail.returnStatus || ''] || detail.returnStatus}</p>

                      {detail.refundAccountNumber && (
                        <div style={{ marginTop: '10px', padding: '10px', background: 'rgba(255, 255, 255, 0.7)', borderRadius: '6px', border: '1px solid rgba(230, 81, 0, 0.2)' }}>
                          <h5 className="adminorders-auto-74">Thông tin tài khoản nhận tiền hoàn trả:</h5>
                          <div className="adminorders-auto-75">
                            <div><strong>Chủ tài khoản:</strong> {detail.refundAccountName}</div>
                            <div><strong>SĐT liên hệ:</strong> {detail.refundPhone}</div>
                            <div><strong>Ngân hàng:</strong> {detail.refundBankName}</div>
                            <div className="adminorders-auto-76">
                              <strong>Số tài khoản:</strong> {detail.refundAccountNumber}
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(detail.refundAccountNumber || '');
                                  showNotification('success', 'Đã sao chép số tài khoản!');
                                }}
                                className="adminorders-auto-77"
                              >
                                Sao chép
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {detail.returnEvidenceUrl && (
                        <div className="adminorders-auto-78">
                          <strong className="adminorders-auto-79">Minh chứng khách hàng đính kèm:</strong>
                          <div className="adminorders-auto-80">
                            {detail.returnEvidenceUrl.toLowerCase().endsWith('.mp4') || detail.returnEvidenceUrl.toLowerCase().endsWith('.mov') || detail.returnEvidenceUrl.toLowerCase().endsWith('.avi') || detail.returnEvidenceUrl.toLowerCase().endsWith('.webm') ? (
                              <video
                                src={`http://localhost:8080${detail.returnEvidenceUrl}`}
                                controls
                                className="adminorders-auto-81"
                              />
                            ) : (
                              <img
                                src={`http://localhost:8080${detail.returnEvidenceUrl}`}
                                alt="Minh chứng trả hàng"
                                className="adminorders-auto-82"
                              />
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {}
                  <div className="adminorders-auto-83">
                    <h4 className="adminorders-auto-84">
                      <FiActivity /> Nhật ký thao tác (Audit Logs)
                    </h4>
                    {detail.statusHistory && detail.statusHistory.length > 0 ? (
                      <div className="adminorders-auto-85">
                        {detail.statusHistory.map((h, idx) => (
                          <div key={idx} className="adminorders-auto-86">
                            <div className="adminorders-auto-87">
                              <div className="adminorders-auto-88" />
                              {idx < detail.statusHistory.length - 1 && <div className="adminorders-auto-89" />}
                            </div>
                            <div className="adminorders-auto-90">
                              <div className="adminorders-auto-91">
                                <span>Nhân viên: <strong>{h.staffName || 'Hệ thống'}</strong></span>
                                <span>{h.createdAt ? fmtDate(h.createdAt) : ''}</span>
                              </div>
                              <div className="adminorders-auto-92">
                                Chuyển từ <span className="adminorders-auto-93">{statusLabel[h.fromStatus || ''] || h.fromStatus}</span> <FiArrowRight className="adminorders-auto-94" /> <span className="adminorders-auto-95">{statusLabel[h.toStatus || ''] || h.toStatus}</span>
                              </div>
                              {h.note && (
                                <div className="adminorders-auto-96">
                                  <FiMessageSquare className="adminorders-auto-97" /> <span>{h.note}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="adminorders-auto-98">Chưa có lịch sử thao tác.</p>
                    )}
                  </div>
                </div>

                <div className="order-items-section">
                  <h3>Sản phẩm</h3>
                  {detail.items?.map((item, i) => (
                    <div key={i} className="order-item-row">
                      <img src={item.image} alt={item.productName} />
                      <div>
                        <div className="item-name">{item.productName}</div>
                        <div className="text-muted text-sm">{item.ram}GB / {item.rom >= 1024 ? `${item.rom / 1024}TB` : `${item.rom}GB`} / {item.color}</div>
                        <div>{fmt(item.price)} x {item.quantity}</div>
                      </div>
                      <div className="price-cell">{fmt(item.price * item.quantity)}</div>
                    </div>
                  ))}
                  <div className="order-total-row">
                    <strong>Tổng cộng: {fmt(detail.total)}</strong>
                  </div>
                </div>

                <div className="order-status-update">
                  <h3>Cập nhật trạng thái</h3>

                  {detail.orderStatus === 'PENDING' ? (
                    <div className="admin-form-group">
                      <label>Ghi chú (tùy chọn)</label>
                      <input value={statusNote} onChange={e => setStatusNote(e.target.value)} placeholder="Ghi chú xác nhận hoặc lý do từ chối..." />
                      <div className="adminorders-auto-99">
                        <button className="btn-primary adminorders-auto-100" onClick={() => handleUpdateStatus('CONFIRMED')} disabled={updating}>
                          {updating ? 'Đang xử lý...' : <><FiCheck /> Xác nhận đơn</>}
                        </button>
                        <button className="btn-primary adminorders-auto-101" onClick={() => handleUpdateStatus('CANCELLED')} disabled={updating}>
                          {updating ? 'Đang xử lý...' : <><FiX /> Từ chối đơn</>}
                        </button>
                      </div>
                    </div>
                  ) : detail.orderStatus === 'CANCEL_REQUEST' ? (
                    <div className="admin-form-group">
                      <label>Ghi chú / Lý do phản hồi (tùy chọn)</label>
                      <input value={statusNote} onChange={e => setStatusNote(e.target.value)} placeholder="Ghi chú cho khách hàng..." />
                      <div className="adminorders-auto-102">
                        <button className="btn-primary adminorders-auto-103" onClick={() => handleConfirmCancel(true)} disabled={updating}>
                          {updating ? 'Đang xử lý...' : <><FiCheck /> Chấp nhận hủy</>}
                        </button>
                        <button className="btn-primary adminorders-auto-104" onClick={() => handleConfirmCancel(false)} disabled={updating}>
                          <FiX /> Từ chối
                        </button>
                      </div>
                    </div>
                  ) : detail.orderStatus === 'RETURN_REQUEST' ? (
                    <div className="admin-form-group">
                      <label>Ghi chú / Lý do phản hồi (tùy chọn)</label>
                      <input value={statusNote} onChange={e => setStatusNote(e.target.value)} placeholder="Ghi chú cho khách hàng..." />
                      <div className="adminorders-auto-105">
                        <button className="btn-primary adminorders-auto-106" onClick={() => handleConfirmReturn(true)} disabled={updating}>
                          {updating ? 'Đang xử lý...' : <><FiCheck /> Chấp nhận trả hàng</>}
                        </button>
                        <button className="btn-primary adminorders-auto-107" onClick={() => handleConfirmReturn(false)} disabled={updating}>
                          <FiX /> Từ chối
                        </button>
                      </div>
                    </div>
                  ) : (['CONFIRMED', 'SHIPPING'].includes(detail.orderStatus)) ? (
                    <>
                      <div className="admin-form-group">
                        <label>Ghi chú (tùy chọn)</label>
                        <input value={statusNote} onChange={e => setStatusNote(e.target.value)} placeholder="Lý do thay đổi trạng thái..." />
                      </div>
                      <div className="adminorders-auto-108">
                        {detail.orderStatus === 'CONFIRMED' && (
                          <button className="btn-primary adminorders-auto-109" onClick={() => handleUpdateStatus('SHIPPING')} disabled={updating}>
                            {updating ? 'Đang cập nhật...' : <><FiCheck /> Bắt đầu giao hàng</>}
                          </button>
                        )}
                        {detail.orderStatus === 'SHIPPING' && (
                          <button className="btn-primary adminorders-auto-110" onClick={() => handleUpdateStatus('DELIVERED')} disabled={updating}>
                            {updating ? 'Đang cập nhật...' : <><FiCheck /> Xác nhận đã giao hàng</>}
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="text-muted text-sm adminorders-auto-111">
                      Đơn hàng đã ở trạng thái cuối, không thể cập nhật thêm.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
