
import { useEffect, useState } from 'react';
import { useParams, useNavigate} from 'react-router-dom';
import axiosClient from '../utils/axiosClient';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { FiStar } from 'react-icons/fi';
import '../styles/ReviewPage.css';
import { useNotification } from '../context/NotificationContext';
import type { Order, OrderItem } from '../types/order';

const ReviewPage = () => {
    const { orderId, productId } = useParams<{ orderId: string; productId: string }>();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [_order, setOrder] = useState<Order | null>(null);
    const [product, setProduct] = useState<OrderItem | null>(null);
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [_alreadyReviewed, setAlreadyReviewed] = useState(false);
    const { showNotification } = useNotification();

    useEffect(() => {
        const fetchData = async () => {
            try {

                const orderRes = await axiosClient.get(`/orders/${orderId}`);
                const orderData = orderRes.data;
                setOrder(orderData);

                const foundProduct = orderData.items.find((item: OrderItem) => item.productId === Number(productId));
                if (!foundProduct) {
                    showNotification('error', 'Sản phẩm không thuộc đơn hàng này');
                    navigate('/orders');
                    return;
                }
                setProduct(foundProduct);

                const reviewsRes = await axiosClient.get(`/reviews/order/${orderId}`);
                const reviewed = reviewsRes.data.some((rev: any) => rev.productId === Number(productId));
                if (reviewed) {
                    setAlreadyReviewed(true);
                    showNotification('error', 'Bạn đã đánh giá sản phẩm này rồi');
                    navigate('/orders');
                    return;
                }
            } catch (error) {
                console.error(error);
                showNotification('error', 'Không thể tải thông tin');
                navigate('/orders');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [orderId, productId, navigate]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (submitting) return;
        setSubmitting(true);
        try {
            await axiosClient.post('/reviews', {
                orderId: Number(orderId),
                productId: Number(productId),
                rating,
                comment,
            });
            showNotification('success', 'Đánh giá thành công');
            navigate('/orders');
        } catch (error: any) {
            showNotification('error', error.response?.data || 'Đánh giá thất bại');
        } finally {
            setSubmitting(false);
        }
    };

    const formatPrice = (price: number) => price.toLocaleString('vi-VN') + 'đ';

    if (loading) return <div>Đang tải...</div>;
    if (!product) return null;

    return (
        <>
            <Header />
            <div className="review-page-container">
                <div className="review-page-card">
                    <div className="review-page-header">
                        <h2>Đánh giá sản phẩm</h2>
                    </div>

                    <div className="product-info-card">
                        <img src={product.image || '/images/placeholder.png'} alt={product.productName} />
                        <div className="product-details">
                            <h3>{product.productName}</h3>
                            <div className="specs">
                                {product.ram && <span>{product.ram}GB RAM</span>}
                                {product.rom && <span>{product.rom}GB ROM</span>}
                                {product.color && <span>{product.color}</span>}
                            </div>
                            <div className="price-quantity">
                                {formatPrice(product.price)} x {product.quantity}
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="review-form-page">
                        <div className="rating-section">
                            <label>Điểm đánh giá:</label>
                             <div className="stars review-stars-container">
                                 {[1, 2, 3, 4, 5].map(star => (
                                     <button
                                         key={star}
                                         type="button"
                                        className="review-star-btn"
                                        onClick={() => setRating(star)}
                                    >
                                        <FiStar size={24} className="review-star-icon" style={{ fill: rating >= star ? '#f59e0b' : 'none' }} />
                                     </button>
                                 ))}
                             </div>
                        </div>

                        <div className="comment-section">
                            <label>Nhận xét của bạn:</label>
                            <textarea
                                rows={5}
                                placeholder="Chia sẻ cảm nhận về sản phẩm..."
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                            />
                        </div>

                        <div className="action-buttons">
                            <button type="button" className="cancel-btn" onClick={() => navigate('/orders')}>
                                Hủy
                            </button>
                            <button type="submit" className="submit-btn" disabled={submitting}>
                                {submitting ? 'Đang gửi...' : 'Gửi đánh giá'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
            <Footer />
        </>
    );
};

export default ReviewPage;