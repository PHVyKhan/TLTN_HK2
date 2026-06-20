import React, { useEffect, useState } from 'react';
import axiosClient from '../utils/axiosClient';
import { FiTrash2, FiStar, FiChevronLeft, FiChevronRight, FiMessageSquare, FiInfo } from 'react-icons/fi';
import type { Review } from '../types/review';

import { useNotification } from '../context/NotificationContext';
import { formatDateTime } from '../utils/dateUtils';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ScrollToTop from '../components/ScrollToTop';
import '../styles/MyReviews.css';

const MyReviews: React.FC = () => {
  const { showNotification, showConfirm } = useNotification();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const fetchMyReviews = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(`/reviews/me?page=${page}&size=5`);
      setReviews(res.data.content || []);
      setTotalPages(res.data.totalPages || 0);
    } catch (err: any) {
      showNotification('error', err.response?.data || 'Lỗi tải đánh giá');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyReviews();
  }, [page]);

  const handleDelete = (id: number) => {
    showConfirm({
      title: 'Xóa đánh giá',
      message: 'Bạn có chắc muốn xóa đánh giá này? Hành động này không thể hoàn tác.',
      confirmText: 'Xóa ngay',
      onConfirm: async () => {
        try {
          await axiosClient.delete(`/reviews/${id}`);
          showNotification('success', 'Đã xóa đánh giá thành công');
          fetchMyReviews();
        } catch (err: any) {
          showNotification('error', err.response?.data || 'Không thể xóa đánh giá');
        }
      }
    });
  };

  const fmtDate = (s: string) => {
    return formatDateTime(s);
  };

  return (
    <>
      <Header />
      <div className="my-reviews-container">
        <div className="my-reviews-header">
          <h1>Đánh giá của bạn</h1>
          <p>Quản lý các đánh giá sản phẩm bạn đã thực hiện</p>
        </div>

        {loading ? (
          <div className="loading-state">Đang tải đánh giá...</div>
        ) : reviews.length > 0 ? (
          <div className="reviews-list">
            {reviews.map((review) => (
              <div key={review.id} className="review-card">
                <div className="review-card-header">
                  <div className="product-info">
                    <Link to={`/product/${review.productId}`} className="product-name">
                      {review.productName || 'Sản phẩm'}
                    </Link>
                    <span className="review-date">{fmtDate(review.createdAt)}</span>
                  </div>
                  <div className="review-status">
                    <span className={`status-tag ${review.approved ? 'approved' : 'pending'}`}>
                      {review.approved ? 'Đã duyệt' : 'Đang chờ duyệt'}
                    </span>
                  </div>
                </div>

                <div className="review-rating">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <FiStar
                      key={i}
                      className={i < review.rating ? 'star-filled' : 'star-empty'}
                      fill={i < review.rating ? '#ffc107' : 'none'}
                      stroke={i < review.rating ? '#ffc107' : '#ccc'}
                    />
                  ))}
                </div>

                <div className="review-content">
                  <p>{review.comment}</p>
                </div>

                {review.reply && (
                  <div className="review-reply">
                    <div className="reply-header">
                      <FiMessageSquare />
                      <span>Phản hồi từ {review.repliedBy || 'Cửa hàng'}</span>
                    </div>
                    <p>{review.reply}</p>
                  </div>
                )}

                <div className="review-actions">
                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(review.id)}
                    title="Xóa đánh giá này"
                  >
                    <FiTrash2 /> Xóa
                  </button>
                </div>
              </div>
            ))}

            {totalPages > 1 && (
              <div className="pagination">
                <button
                  disabled={page === 0}
                  onClick={() => setPage(p => p - 1)}
                >
                  <FiChevronLeft /> Trước
                </button>
                <span>Trang {page + 1} / {totalPages}</span>
                <button
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage(p => p + 1)}
                >
                  Sau <FiChevronRight />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="empty-state">
            <FiInfo size={48} />
            <p>Bạn chưa có đánh giá nào.</p>
            <Link to="/orders" className="btn-shop-now">Xem đơn hàng để đánh giá</Link>
          </div>
        )}
      </div>
      <Footer />
      <ScrollToTop />
    </>
  );
};

export default MyReviews;
