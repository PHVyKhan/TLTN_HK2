import '../styles/ReviewSection.css';
﻿import { useState, useEffect, useCallback } from 'react';
import { FiStar, FiUser, FiClock, FiTrash2, FiAward, FiCheckCircle } from 'react-icons/fi';
import axiosClient from '../utils/axiosClient';
import '../styles/ReviewSection.css';
import { useNotification } from '../context/NotificationContext';
import type { Review,ReviewSectionProps } from '../types/review';
import { useAuth } from '../context/AuthContext';

const ReviewSection = ({ productId }: ReviewSectionProps) => {
    const { user, isLoggedIn } = useAuth();
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const { showNotification,showConfirm } = useNotification();

    const currentUserId = user?.id || null;

    const [myReview, setMyReview] = useState<Review | null>(null);
    const [otherReviews, setOtherReviews] = useState<Review[]>([]);

    const fetchReviews = useCallback(async () => {
        try {
            setLoading(true);
            const res = await axiosClient.get(`/reviews/product/${productId}`);
            const all: Review[] = res.data ?? [];
            setReviews(all);
        } catch (err) {
            console.error('Lỗi tải đánh giá', err);
        } finally {
            setLoading(false);
        }
    }, [productId]);

    useEffect(() => {
        fetchReviews();
    }, [fetchReviews]);

    useEffect(() => {
        if (currentUserId !== null) {
            setMyReview(reviews.find(r => r.userId === currentUserId) ?? null);
            setOtherReviews(reviews.filter(r => r.userId !== currentUserId));
        } else {
            setMyReview(null);
            setOtherReviews(reviews);
        }
    }, [reviews, currentUserId]);

    const handleDeleteReview = (reviewId: number) => {
        showConfirm({
            title: 'Xóa đánh giá',
            message: 'Bạn có chắc muốn xóa đánh giá này?',
            confirmText: 'Xóa',
            cancelText: 'Hủy',
            onConfirm: async () => {
                try {
                    await axiosClient.delete(`/reviews/${reviewId}`);
                    showNotification('success', 'Đã xóa đánh giá');
                    fetchReviews();
                } catch (err: any) {
                    showNotification('error', err.response?.data || 'Xóa thất bại');
                }
            },
        });
    };

    const formatDate = (isoString: string) =>
        new Date(isoString).toLocaleDateString('vi-VN');

    const renderStars = (rating: number) =>
        [...Array(5)].map((_, i) => (
            <FiStar key={i} className={i < rating ? 'star-filled' : 'star-empty'} />
        ));

    const ReviewCard = ({ review, isOwn = false }: { review: Review; isOwn?: boolean }) => (
        <div className={`review-item${isOwn ? ' review-item--own' : ''}`}>
            <div className="review-header">
                <div className="reviewer-info">
                    <FiUser className="reviewer-icon" />
                    <span className="reviewer-name">{review.userName}</span>
                </div>
                <div className="review-header-right">
                    <div className="review-date">
                        <FiClock />
                        <span>{formatDate(review.createdAt)}</span>
                    </div>
                    {isOwn && (
                        <button
                            className="delete-review-btn"
                            title="Xóa đánh giá"
                            onClick={() => handleDeleteReview(review.id)}
                        >
                            <FiTrash2 />
                            <span>Xóa</span>
                        </button>
                    )}
                </div>
            </div>
            <div className="review-rating">{renderStars(review.rating)}</div>
            <p className="review-comment">{review.comment}</p>
            {review.reply && (
                <div className="review-reply reviewsection-auto-17">
                    <div className="reviewsection-auto-18">
                        <FiCheckCircle className="reviewsection-auto-19" />
                        <span className="reviewsection-auto-20">
                            {review.repliedBy || 'Phone Store'}
                        </span>
                        {review.repliedAt && (
                            <span className="reviewsection-auto-21">
                                {formatDate(review.repliedAt)}
                            </span>
                        )}
                    </div>
                    <p className="reviewsection-auto-22">
                        {review.reply}
                    </p>
                </div>
            )}
        </div>
    );

    const showMyReview = isLoggedIn && myReview !== null;

    return (
        <div className="review-section">
            <h3>Đánh giá &amp; Bình luận</h3>

            {}
            {showMyReview && (
                <div className="my-review-block">
                    <div className="my-review-label reviewsection-auto-23">
                        <FiAward className="my-review-label-icon" />
                        <span>Đánh giá của bạn</span>
                    </div>
                    <ReviewCard review={myReview!} isOwn />
                </div>
            )}

            {}
            <div className="other-reviews-block reviewsection-auto-24">
                {showMyReview && otherReviews.length > 0 && (
                    <div className="other-review-label reviewsection-auto-25">
                        Đánh giá của người khác
                    </div>
                )}
                <div className="review-list">
                    {loading ? (
                        <div className="review-loading">Đang tải bình luận...</div>
                    ) : otherReviews.length === 0 ? (
                        <div className="review-empty">
                            {showMyReview
                                ? 'Chưa có đánh giá nào khác cho sản phẩm này.'
                                : 'Chưa có đánh giá nào cho sản phẩm này.'}
                        </div>
                    ) : (
                        otherReviews.map(review => (
                            <ReviewCard key={review.id} review={review} />
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default ReviewSection;