import '../../styles/admin/AdminReviews.css';
﻿import { useEffect, useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import { FiSearch, FiEyeOff, FiEye, FiTrash2, FiChevronLeft, FiChevronRight, FiStar, FiRefreshCw, FiMessageSquare, FiCheckCircle, FiAlertTriangle } from 'react-icons/fi';
import type { AdminReview } from '../../types/admin';
import '../../styles/admin/AdminTable.css';
import { useNotification } from '../../context/NotificationContext';
import { formatDateTime, parseAnyDate } from '../../utils/dateUtils';

const AdminReviews = () => {
  const { showNotification, showConfirm } = useNotification();

  const isExpired = (deletedAt?: string) => {
    if (!deletedAt) return false;
    const parsed = parseAnyDate(deletedAt);
    if (!parsed) return false;
    return parsed < new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  };

  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [hiddenFilter, setHiddenFilter] = useState('');
  const [activeTab, setActiveTab] = useState<'active' | 'trash'>('active');
  const [replyingReviewId, setReplyingReviewId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');

  const fetchReviews = async () => {
    setLoading(true);
    try {
      if (activeTab === 'trash') {
        const res = await axiosClient.get(`/admin/reviews/deleted?page=${page}&size=10`);
        setReviews(res.data.content || []);
        setTotalPages(res.data.totalPages || 0);
      } else {
        const filter: any = {};
        if (keyword) filter.keyword = keyword;
        if (ratingFilter) filter.rating = Number(ratingFilter);
        if (hiddenFilter !== '') filter.hidden = hiddenFilter === 'true';
        const res = await axiosClient.post(`/admin/reviews/filter?page=${page}&size=10`, filter);
        setReviews(res.data.content || []);
        setTotalPages(res.data.totalPages || 0);
      }
    } catch (err: any) { showNotification('error', err.response?.data || 'Lỗi tải đánh giá'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchReviews(); }, [page, ratingFilter, hiddenFilter, activeTab]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); setPage(0); fetchReviews(); };

  const getErrorMsg = (err: any) => {
    if (err.response?.data && typeof err.response.data === 'object') {
      return err.response.data.message || err.response.data.error || 'Lỗi hệ thống';
    }
    return err.response?.data || 'Lỗi';
  };

  const handleHide = async (id: number) => {
    try { await axiosClient.put(`/admin/reviews/${id}/hide`); showNotification('success', 'Ẩn đánh giá thành công'); fetchReviews(); }
    catch (err: any) { showNotification('error', getErrorMsg(err)); }
  };

  const handleUnhide = async (id: number) => {
    try { await axiosClient.put(`/admin/reviews/${id}/unhide`); showNotification('success', 'Hiện đánh giá thành công'); fetchReviews(); }
    catch (err: any) { showNotification('error', getErrorMsg(err)); }
  };

  const handleApprove = async (id: number) => {
    try {
      await axiosClient.put(`/admin/reviews/${id}/approve`);
      showNotification('success', 'Duyệt đánh giá thành công');
      fetchReviews();
    } catch (err: any) { showNotification('error', getErrorMsg(err)); }
  };

  const handleDelete = async (id: number) => {
    showConfirm({
      title: 'Xóa đánh giá',
      message: 'Bạn có chắc muốn xóa đánh giá này?',
      confirmText: 'Xóa',
      onConfirm: async () => {
        try { await axiosClient.delete(`/admin/reviews/${id}`); showNotification('success', 'Xóa đánh giá thành công'); fetchReviews(); }
        catch (err: any) { showNotification('error', getErrorMsg(err)); }
      },
    });
  };

  const handleRestore = async (id: number) => {
    try {
      await axiosClient.put(`/admin/reviews/${id}/restore`);
      showNotification('success', 'Khôi phục đánh giá thành công');
      fetchReviews();
    } catch (err: any) { showNotification('error', getErrorMsg(err)); }
  };

  const handleReplySubmit = async () => {
    if (!replyingReviewId) return;
    try {
      await axiosClient.post(`/admin/reviews/${replyingReviewId}/reply`, { reply: replyText });
      showNotification('success', 'Đã lưu câu trả lời thành công');
      setReplyingReviewId(null);
      fetchReviews();
    } catch (err: any) {
      showNotification('error', getErrorMsg(err));
    }
  };

  const fmtDate = (s: string) => s ? formatDateTime(s) : '';

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Đánh giá</h1>
          <p className="page-subtitle">Kiểm duyệt và xóa đánh giá của khách hàng</p>
        </div>
      </div>

      <div className="admin-tabs">
        <button className={activeTab === 'active' ? 'active' : ''} onClick={() => { setActiveTab('active'); setPage(0); }}>Đang hiển thị</button>
        <button className={activeTab === 'trash' ? 'active' : ''} onClick={() => { setActiveTab('trash'); setPage(0); }}>Đã xóa</button>
      </div>

      {activeTab === 'active' && (
        <div className="admin-filters">
          <form onSubmit={handleSearch} className="search-bar">
            <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Tìm theo tên, sản phẩm" />
            <button type="submit"><FiSearch /></button>
          </form>
          <select value={ratingFilter} onChange={e => { setRatingFilter(e.target.value); setPage(0); }}>
            <option value="">Tất cả sao</option>
            {[5, 4, 3, 2, 1].map(n => (
              <option key={n} value={n}>
                {''.repeat(n) + '☆'.repeat(5 - n)} ({n} sao)
              </option>
            ))}
          </select>
          <select value={hiddenFilter} onChange={e => { setHiddenFilter(e.target.value); setPage(0); }}>
            <option value="">Tất cả</option>
            <option value="false">Đang hiển thị</option>
            <option value="true">Đã ẩn</option>
          </select>
        </div>
      )}

      {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Khách hàng</th>
                <th>Sản phẩm</th>
                <th>Đánh giá</th>
                <th>Nội dung</th>
                <th>Ngày</th>
                {activeTab === 'trash' ? <th>Ngày xóa</th> : <th>Trạng thái</th>}
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map(r => (
                <tr key={r.id} className={r.hidden ? 'row-hidden' : ''}>
                  <td>{r.userName}</td>
                  <td className="text-sm">{r.productName}</td>
                  <td>
                    <span className="adminreviews-auto-167">
                      {r.rating} <FiStar className="adminreviews-auto-168" />
                    </span>
                  </td>
                  <td className="review-comment">{r.comment}</td>
                  <td className="text-sm">{fmtDate(r.createdAt)}</td>
                  {activeTab === 'trash' ? (
                    <td className="adminreviews-auto-169">
                      {r.deletedAt ? fmtDate(r.deletedAt) : '—'}
                      {isExpired(r.deletedAt) && (
                        <div className="adminreviews-auto-170">
                          <FiAlertTriangle /> Hết hạn khôi phục
                        </div>
                      )}
                    </td>
                  ) : (
                    <td>
                      <div className="status-badges adminreviews-auto-171">
                        <span className={`status-badge ${r.approved ? 'status-success' : 'status-warning'}`}>
                          {r.approved ? 'Đã duyệt' : 'Chờ duyệt'}
                        </span>
                        {r.hidden && (
                          <span className="status-badge status-danger">Đã ẩn</span>
                        )}
                      </div>
                    </td>
                  )}
                  <td>
                    <div className="action-btns">
                      {activeTab === 'trash' ? (
                        <button
                          className="btn-icon-restore"
                          onClick={() => handleRestore(r.id)}
                          disabled={isExpired(r.deletedAt)}
                          title={isExpired(r.deletedAt) ? 'Không thể khôi phục: đã xóa quá 7 ngày' : 'Khôi phục'}
                          style={{ color: isExpired(r.deletedAt) ? '#9ca3af' : '#10b981', display: 'flex', alignItems: 'center', gap: '4px', cursor: isExpired(r.deletedAt) ? 'not-allowed' : 'pointer' }}
                        >
                          <FiRefreshCw /> Khôi phục
                        </button>
                      ) : (
                        <>
                          {!r.approved && (
                            <button className="btn-icon-approve" onClick={() => handleApprove(r.id)} title="Duyệt đánh giá"><FiCheckCircle /></button>
                          )}
                          {r.hidden
                            ? <button className="btn-icon-edit" onClick={() => handleUnhide(r.id)} title="Hiện lại"><FiEye /></button>
                            : <button className="btn-icon-del" onClick={() => handleHide(r.id)} title="Ẩn đánh giá"><FiEyeOff /></button>
                          }
                          <button className="btn-icon-reply" onClick={() => { setReplyingReviewId(r.id); setReplyText(r.reply || ''); }} title="Trả lời"><FiMessageSquare /></button>
                          <button className="btn-icon-del" onClick={() => handleDelete(r.id)} title="Xóa"><FiTrash2 /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {reviews.length === 0 && (
                <tr>
                  <td colSpan={7} className="adminreviews-auto-172">
                    {activeTab === 'trash' ? 'Không có đánh giá nào đã xóa.' : 'Chưa có đánh giá nào phù hợp.'}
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

      {replyingReviewId !== null && (
        <div className="admin-modal-overlay">
          <div className="admin-modal adminreviews-auto-173">
            <div className="modal-header">
              <h2>Trả lời Đánh giá</h2>
              <button onClick={() => setReplyingReviewId(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <textarea
                className="form-input adminreviews-auto-174"
                rows={4}
                placeholder="Nhập câu trả lời của cửa hàng..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setReplyingReviewId(null)}>Hủy</button>
              <button className="btn-primary" onClick={handleReplySubmit}>Gửi trả lời</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminReviews;
