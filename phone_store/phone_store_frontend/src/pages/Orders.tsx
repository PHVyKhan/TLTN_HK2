import '../styles/Orders.css';
﻿
import { useEffect, useState } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import axiosClient from '../utils/axiosClient';
import { Link } from 'react-router-dom';
import { FiEye, FiRefreshCcw, FiXCircle, FiStar, FiClock, FiPackage, FiTruck, FiCheckCircle, FiCircle, FiAlertCircle } from 'react-icons/fi';
import ReviewProductListModal from '../components/ReviewProductListModal';
import '../styles/Orders.css';
import { useNotification } from '../context/NotificationContext';
import ScrollToTop from '../components/ScrollToTop';
import Pagination from '../components/Pagination';
import type { Order, ReviewOrderItem } from '../types/order';
import { CANCEL_REASONS, RETURN_REASONS } from '../constants/returnReasons';

const statusTabs = [
    { key: '', label: 'Tất cả' },
    { key: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
    { key: 'PENDING', label: 'Chờ xác nhận' },
    { key: 'CONFIRMED', label: 'Đã xác nhận' },
    { key: 'SHIPPING', label: 'Đang giao hàng' },
    { key: 'DELIVERED', label: 'Đã giao' },
    { key: 'CANCEL_REQUEST', label: 'Chờ hủy' },
    { key: 'CANCELLED', label: 'Đã hủy' },
    { key: 'RETURN_REQUEST', label: 'Chờ trả hàng' },
    { key: 'RETURNED', label: 'Đã trả hàng' },
];

const Orders = () => {
    const [activeStatus, setActiveStatus] = useState('');
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

    const [showCancelModal, setShowCancelModal] = useState(false);
    const [cancelOrderId, setCancelOrderId] = useState<number | null>(null);
    const [cancelReason, setCancelReason] = useState('');
    const [submittingCancel, setSubmittingCancel] = useState(false);
    const { showNotification } = useNotification();

    const [modalOpen, setModalOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [reviewItems, setReviewItems] = useState<ReviewOrderItem[]>([]);

    const [showReturnModal, setShowReturnModal] = useState(false);
    const [selectedOrderForReturn, setSelectedOrderForReturn] = useState<Order | null>(null);
    const [returnReason, setReturnReason] = useState('');
    const [submittingReturn, setSubmittingReturn] = useState(false);
    const [returnEvidenceUrl, setReturnEvidenceUrl] = useState('');
    const [refundAccountName, setRefundAccountName] = useState('');
    const [refundPhone, setRefundPhone] = useState('');
    const [refundBankName, setRefundBankName] = useState('');
    const [refundAccountNumber, setRefundAccountNumber] = useState('');
    const [uploadingEvidence, setUploadingEvidence] = useState(false);

    useEffect(() => {
        fetchOrders();
    }, [activeStatus, page]);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const params: any = { page, size: 10 };
            if (activeStatus) params.status = activeStatus;
            const res = await axiosClient.get('/orders/my', { params });
            setOrders(res.data.content);
            setTotalPages(res.data.totalPages);
        } catch (error) {
            console.error(error);
            showNotification('error', 'Không thể tải đơn hàng');
        } finally {
            setLoading(false);
        }
    };

    const handleCancelOrder = (orderId: number) => {
        setCancelOrderId(orderId);
        setCancelReason('');
        setShowCancelModal(true);
    };

    const submitCancelOrder = async () => {
        if (!cancelReason.trim()) {
            showNotification('error', 'Vui lòng nhập lý do hủy');
            return;
        }
        setSubmittingCancel(true);
        try {
            await axiosClient.put(`/orders/cancel/${cancelOrderId}?reason=${encodeURIComponent(cancelReason)}`);
            showNotification('success', 'Yêu cầu hủy đã được gửi. Vui lòng chờ xác nhận từ cửa hàng.');
            setShowCancelModal(false);
            fetchOrders();
        } catch (error: any) {
            showNotification('error', error.response?.data || 'Gửi yêu cầu hủy thất bại');
        } finally {
            setSubmittingCancel(false);
        }
    };

    const handleBuyAgain = async (order: Order) => {
        try {
            for (const item of order.items) {
                await axiosClient.post('/cart/add', {
                    variantId: item.variantId,
                    quantity: item.quantity
                });
            }
            showNotification('success', 'Đã thêm vào giỏ hàng');
            window.location.href = '/cart';
        } catch (error: any) {
            showNotification('error', error.response?.data || 'Không thể thêm vào giỏ hàng');
        }
    };

    const openReviewModal = async (order: Order) => {
        try {
            const reviewsRes = await axiosClient.get(`/reviews/order/${order.id}`);
            const reviewedMap = new Map<number, boolean>();
            reviewsRes.data.forEach((review: any) => {
                reviewedMap.set(review.productId, true);
            });
            const itemsWithStatus = order.items.map(item => ({
                ...item,
                reviewed: reviewedMap.get(item.productId) || false
            }));
            setReviewItems(itemsWithStatus);
            setSelectedOrder(order);
            setModalOpen(true);
        } catch (error) {
            console.error(error);
            showNotification('error', 'Không thể tải thông tin đánh giá');
        }
    };

    const openReturnModal = (order: Order) => {
        setSelectedOrderForReturn(order);
        setReturnReason('');
        setReturnEvidenceUrl('');
        setRefundAccountName('');
        setRefundPhone('');
        setRefundBankName('');
        setRefundAccountNumber('');
        setShowReturnModal(true);
    };

    const handleEvidenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');

        if (!isImage && !isVideo) {
            showNotification('error', 'Chỉ chấp nhận file ảnh hoặc video!');
            return;
        }

        if (isVideo && file.size > 15 * 1024 * 1024) {
            showNotification('error', 'Dung lượng video unboxing tối đa là 15MB!');
            return;
        }

        setUploadingEvidence(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await axiosClient.post('/orders/return-request/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setReturnEvidenceUrl(res.data.url);
            showNotification('success', 'Tải lên minh chứng thành công!');
        } catch (err: any) {
            showNotification('error', err.response?.data || 'Không thể tải lên file');
        } finally {
            setUploadingEvidence(false);
        }
    };

    const handleSubmitReturn = async () => {
        if (!returnReason.trim()) {
            showNotification('error', 'Vui lòng nhập lý do trả hàng');
            return;
        }
        if (!refundAccountName.trim()) {
            showNotification('error', 'Vui lòng nhập tên chủ tài khoản nhận hoàn tiền');
            return;
        }
        if (!refundPhone.trim()) {
            showNotification('error', 'Vui lòng nhập số điện thoại liên hệ hoàn tiền');
            return;
        }
        if (!refundBankName.trim()) {
            showNotification('error', 'Vui lòng nhập tên ngân hàng');
            return;
        }
        if (!refundAccountNumber.trim()) {
            showNotification('error', 'Vui lòng nhập số tài khoản ngân hàng');
            return;
        }

        setSubmittingReturn(true);
        try {
            await axiosClient.post('/orders/return-request', {
                orderId: selectedOrderForReturn!.id,
                reason: returnReason,
                returnEvidenceUrl,
                refundAccountName,
                refundPhone,
                refundBankName,
                refundAccountNumber
            });
            showNotification('success', 'Yêu cầu trả hàng đã được gửi. Chúng tôi sẽ xử lý trong thời gian sớm nhất.');
            setShowReturnModal(false);
            fetchOrders();
        } catch (error: any) {
            showNotification('error', error.response?.data || 'Gửi yêu cầu thất bại');
        } finally {
            setSubmittingReturn(false);
        }
    };

    const canRequestReturn = (order: Order) => {
        if (order.orderStatus !== 'DELIVERED') return false;
        if (order.returnRequested) return false;
        if (order.deliveredAt) {
            const deliveredDate = new Date(order.deliveredAt);
            const now = new Date();
            const diffDays = (now.getTime() - deliveredDate.getTime()) / (1000 * 3600 * 24);
            if (diffDays > 7) return false;
        }
        return true;
    };

    const canReview = (order: Order) => {
        if (order.orderStatus !== 'DELIVERED') return false;
        if (order.deliveredAt) {
            const deliveredDate = new Date(order.deliveredAt);
            const now = new Date();
            const diffDays = (now.getTime() - deliveredDate.getTime()) / (1000 * 3600 * 24);
            if (diffDays > 7) return false;
        }
        return true;
    };

    const formatPrice = (value: number) => value.toLocaleString('vi-VN') + 'đ';

    const parseAnyDate = (dateStr?: string) => {
        if (!dateStr) return null;
        const parts = dateStr.split(' ');
        if (parts.length === 2 && parts[0].includes('/')) {
            const [d, m, y] = parts[0].split('/');
            const [hr, min, sec] = parts[1].split(':');
            return new Date(Number(y), Number(m) - 1, Number(d), Number(hr) || 0, Number(min) || 0, Number(sec) || 0);
        }
        return new Date(dateStr);
    };

    const formatDate = (iso?: string) => {
        const d = parseAnyDate(iso);
        if (!d || isNaN(d.getTime())) return '--';
        const pad = (n: number) => n.toString().padStart(2, '0');
        return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    const getStatusLabel = (status: string) => {
        const map: Record<string, string> = {
            PENDING_PAYMENT: 'Chờ thanh toán',
            PENDING: 'Chờ xác nhận',
            CONFIRMED: 'Đã xác nhận',
            PROCESSING: 'Đã xác nhận',
            SHIPPING: 'Đang giao hàng',
            SHIPPED: 'Đang giao hàng',
            DELIVERED: 'Đã giao',
            CANCELLED: 'Đã hủy',
            CANCEL_REQUEST: 'Chờ hủy',
            CANCEL_REQUESTED: 'Chờ hủy',
            RETURN_REQUEST: 'Chờ trả hàng',
            RETURN_REQUESTED: 'Chờ trả hàng',
            RETURNED: 'Đã trả hàng',
        };
        return map[status] || status;
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'PENDING_PAYMENT': return <FiClock />;
            case 'PENDING': return <FiClock />;
            case 'CONFIRMED':
            case 'PROCESSING': return <FiPackage />;
            case 'SHIPPING':
            case 'SHIPPED': return <FiTruck />;
            case 'DELIVERED': return <FiCheckCircle />;
            case 'CANCELLED': return <FiXCircle />;
            case 'CANCEL_REQUEST':
            case 'CANCEL_REQUESTED': return <FiAlertCircle />;
            case 'RETURN_REQUEST':
            case 'RETURN_REQUESTED': return <FiRefreshCcw />;
            case 'RETURNED': return <FiCheckCircle />;
            default: return <FiCircle />;
        }
    };

    const getStatusClass = (status: string) => {
        switch (status) {
            case 'PENDING_PAYMENT': return 'status-pending-payment';
            case 'PENDING': return 'status-pending';
            case 'CONFIRMED':
            case 'PROCESSING': return 'status-processing';
            case 'SHIPPING':
            case 'SHIPPED': return 'status-shipped';
            case 'DELIVERED': return 'status-delivered';
            case 'CANCELLED': return 'status-cancelled';
            case 'CANCEL_REQUEST':
            case 'CANCEL_REQUESTED': return 'status-cancel-requested';
            case 'RETURN_REQUEST':
            case 'RETURN_REQUESTED': return 'status-return-requested';
            case 'RETURNED': return 'status-returned';
            default: return '';
        }
    };

    const getReturnStatusText = (status?: string) => {
        switch (status) {
            case 'PENDING':
                return (
                    <span className="order-status-group">
                        <FiClock className="orders-auto-219" /> Yêu cầu trả hàng đang chờ duyệt
                    </span>
                );
            case 'APPROVED':
                return (
                    <span className="order-status-group">
                        <FiCheckCircle className="orders-auto-220" /> Yêu cầu trả hàng được chấp nhận
                    </span>
                );
            case 'REJECTED':
                return (
                    <span className="order-status-group">
                        <FiXCircle className="orders-auto-221" /> Yêu cầu trả hàng bị từ chối
                    </span>
                );
            default: return null;
        }
    };

    return (
        <>
            <Header />
            <div className="orders-page">
                <div className="orders-container">
                    <h2 className="order-title-group">
                        <FiPackage className="orders-auto-222" /> Đơn hàng của bạn
                    </h2>

                    <div className="status-tabs">
                        {statusTabs.map(tab => (
                            <button
                                key={tab.key}
                                className={`status-tab ${activeStatus === tab.key ? 'active' : ''}`}
                                onClick={() => {
                                    setActiveStatus(tab.key);
                                    setPage(0);
                                }}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <div className="loading">Đang tải...</div>
                    ) : orders.length === 0 ? (
                        <div className="empty-orders">Không có đơn hàng nào.</div>
                    ) : (
                        <>
                            <div className="orders-list">
                                {orders.map(order => (
                                    <div key={order.id} className="order-card">
                                        <div className="order-header">
                                            <div className="order-code">Mã đơn: {order.orderCode}</div>
                                            <div className="order-date">{formatDate(order.createdAt)}</div>
                                            <div className={`order-status-badge ${getStatusClass(order.orderStatus)}`}>
                                                <span className="status-icon">{getStatusIcon(order.orderStatus)}</span>
                                                {getStatusLabel(order.orderStatus)}
                                            </div>
                                        </div>

                                        {}
                                        {(order.orderStatus === 'CANCEL_REQUEST' || order.orderStatus === 'CANCEL_REQUESTED') && (
                                            <div className="cancel-requested-notice">
                                                <FiAlertCircle />
                                                <span>
                                                    Yêu cầu hủy đang chờ xác nhận từ cửa hàng.
                                                    {order.cancelReason && <em> Lý do: {order.cancelReason}</em>}
                                                </span>
                                            </div>
                                        )}

                                        {order.orderStatus === 'CANCELLED' && order.cancelReason && (
                                            <div className="cancel-reason">
                                                <strong>Lý do hủy:</strong> {order.cancelReason}
                                                <br />
                                                <strong>Thời gian hủy:</strong> {formatDate(order.cancelledAt)}
                                            </div>
                                        )}

                                        {}
                                        {order.returnRequested && order.returnStatus !== 'NONE' && (
                                            <div className={`return-status-info return-${order.returnStatus?.toLowerCase()}`}>
                                                {getReturnStatusText(order.returnStatus)}
                                                {order.returnReason && <span> - Lý do: {order.returnReason}</span>}
                                            </div>
                                        )}

                                        <div className="order-summary">
                                            <div className="order-total">
                                                Tổng tiền: <strong>{formatPrice(order.total)}</strong>
                                            </div>
                                            <button
                                                className="toggle-detail-btn"
                                                onClick={() => setExpandedOrderId(expandedOrderId === order.id ? null : order.id)}
                                            >
                                                {expandedOrderId === order.id ? 'Ẩn chi tiết' : 'Xem chi tiết'}
                                            </button>
                                        </div>

                                        {expandedOrderId === order.id && (
                                            <div className="order-detail">
                                                <div className="order-items">
                                                    {order.items.map(item => (
                                                        <div key={item.id} className="order-item">
                                                            <img src={item.image} alt={item.productName} />
                                                            <div className="item-info">
                                                                <div className="item-name">{item.productName}</div>
                                                                <div className="item-specs">
                                                                    {item.ram ? `${item.ram}GB / ` : ''}
                                                                    {item.rom ? `${item.rom}GB / ` : ''}
                                                                    {item.color || ''}
                                                                </div>
                                                                <div className="item-price">
                                                                    {formatPrice(item.price)} x {item.quantity}
                                                                </div>
                                                            </div>
                                                            <div className="item-total">
                                                                {formatPrice(item.price * item.quantity)}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>

                                                <div className="order-actions">
                                                    {order.orderStatus === 'PENDING' && (
                                                        <button
                                                            className="cancel-order-btn"
                                                            onClick={() => handleCancelOrder(order.id)}
                                                        >
                                                            <FiXCircle className="btn-icon" /> Yêu cầu hủy
                                                        </button>
                                                    )}
                                                    {order.orderStatus === 'DELIVERED' && (
                                                        <>
                                                            <button
                                                                className="buy-again-btn"
                                                                onClick={() => handleBuyAgain(order)}
                                                            >
                                                                <FiRefreshCcw className="btn-icon" /> Mua lại
                                                            </button>
                                                            {canReview(order) && (
                                                                <button
                                                                    className="review-btn"
                                                                    onClick={() => openReviewModal(order)}
                                                                >
                                                                    <FiStar className="btn-icon" /> Đánh giá
                                                                </button>
                                                            )}
                                                            {canRequestReturn(order) && (
                                                                <button
                                                                    className="return-order-btn orders-auto-223"
                                                                    onClick={() => openReturnModal(order)}
                                                                >
                                                                    <FiRefreshCcw className="btn-icon" /> Yêu cầu trả hàng
                                                                </button>
                                                            )}
                                                        </>
                                                    )}
                                                    {order.orderStatus === 'CANCELLED' && (
                                                        <button
                                                            className="buy-again-btn"
                                                            onClick={() => handleBuyAgain(order)}
                                                        >
                                                            <FiRefreshCcw className="btn-icon" /> Mua lại
                                                        </button>
                                                    )}
                                                    <Link to={`/order/${order.id}`} className="view-detail-link">
                                                        <FiEye className="link-icon" /> Xem chi tiết
                                                    </Link>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <Pagination
                                currentPage={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                            />
                        </>
                    )}
                </div>
            </div>

            {}
            {modalOpen && selectedOrder && (
                <ReviewProductListModal
                    isOpen={modalOpen}
                    onClose={() => setModalOpen(false)}
                    orderId={selectedOrder.id}
                    items={reviewItems}
                />
            )}

            {}
            {showReturnModal && selectedOrderForReturn && (
                <div className="modal-overlay" onClick={() => setShowReturnModal(false)}>
                    <div
                        className="return-modal"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            maxHeight: '90vh',
                            width: '90%',
                            maxWidth: '600px',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            borderRadius: '12px',
                            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                            background: '#ffffff',
                            padding: '24px 24px 16px 24px'
                        }}
                    >
                        <h3 className="return-modal-title">Yêu cầu trả hàng</h3>
                        <p className="return-modal-subtitle">Đơn hàng: <strong>{selectedOrderForReturn.orderCode}</strong></p>

                        <div className="return-modal-body">
                            <div className="reason-suggestions">
                                <p className="suggestion-label">Chọn nhanh lý do trả hàng:</p>
                                <div className="suggestion-buttons">
                                    {RETURN_REASONS.map(reason => (
                                        <button
                                            key={reason}
                                            type="button"
                                            className="suggestion-btn"
                                            onClick={() => setReturnReason(reason)}
                                        >
                                            {reason}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <textarea
                                rows={4}
                                placeholder="Hoặc nhập lý do chi tiết..."
                                value={returnReason}
                                onChange={(e) => setReturnReason(e.target.value)}
                            />

                            {}
                            <div className="return-evidence-section">
                                <label className="return-evidence-label">
                                    Minh chứng bằng hình ảnh hoặc video:
                                </label>
                                <input
                                    type="file"
                                    accept="image/*,video/*"
                                    onChange={handleEvidenceUpload}
                                    className="return-evidence-input"
                                    disabled={uploadingEvidence}
                                />
                                {uploadingEvidence && (
                                    <p className="return-evidence-loading">
                                        Đang tải lên file minh chứng...
                                    </p>
                                )}
                                {returnEvidenceUrl && (
                                    <div className="return-evidence-preview-wrapper">
                                        <p className="return-evidence-success">
                                            <FiCheckCircle /> Đã nhận minh chứng:
                                        </p>
                                        <div className="return-evidence-media-container">
                                            {returnEvidenceUrl.toLowerCase().endsWith('.mp4') || returnEvidenceUrl.toLowerCase().endsWith('.mov') || returnEvidenceUrl.toLowerCase().endsWith('.avi') || returnEvidenceUrl.toLowerCase().endsWith('.webm') ? (
                                                <video
                                                    src={`http://localhost:8080${returnEvidenceUrl}`}
                                                    controls
                                                    className="return-evidence-video"
                                                />
                                            ) : (
                                                <img
                                                    src={`http://localhost:8080${returnEvidenceUrl}`}
                                                    alt="Minh chứng"
                                                    className="return-evidence-img"
                                                />
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {}
                            <div className="return-bank-section">
                                <h4 className="return-bank-title">
                                    Thông tin nhận tiền hoàn trả:
                                </h4>
                                <div className="return-bank-grid">
                                    <div>
                                        <label className="return-bank-label">
                                            Tên chủ tài khoản:
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="VÍ DỤ: NGUYEN VAN A"
                                            value={refundAccountName}
                                            onChange={(e) => setRefundAccountName(e.target.value.toUpperCase())}
                                            className="return-bank-input"
                                        />
                                    </div>
                                    <div>
                                        <label className="return-bank-label">
                                            Số điện thoại liên hệ:
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Nhập SĐT..."
                                            value={refundPhone}
                                            onChange={(e) => setRefundPhone(e.target.value)}
                                            className="return-bank-input"
                                        />
                                    </div>
                                    <div>
                                        <label className="return-bank-label">
                                            Tên ngân hàng:
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Ví dụ: MB Bank, Vietcombank..."
                                            value={refundBankName}
                                            onChange={(e) => setRefundBankName(e.target.value)}
                                            className="return-bank-input"
                                        />
                                    </div>
                                    <div>
                                        <label className="return-bank-label">
                                            Số tài khoản:
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Nhập số tài khoản..."
                                            value={refundAccountNumber}
                                            onChange={(e) => setRefundAccountNumber(e.target.value)}
                                            className="return-bank-input"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="modal-actions return-modal-actions">
                            <button onClick={() => setShowReturnModal(false)} disabled={submittingReturn || uploadingEvidence}>Hủy</button>
                            <button onClick={handleSubmitReturn} disabled={submittingReturn || uploadingEvidence}>
                                {submittingReturn ? 'Đang gửi...' : 'Gửi yêu cầu'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {}
            {showCancelModal && (
                <div className="modal-overlay" onClick={() => setShowCancelModal(false)}>
                    <div className="cancel-modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Yêu cầu hủy đơn hàng</h3>
                        <p className="cancel-modal-note">Yêu cầu của bạn sẽ được gửi đến cửa hàng để xác nhận.</p>
                        <div className="reason-suggestions">
                            <p className="suggestion-label">Chọn nhanh lý do:</p>
                            <div className="suggestion-buttons">
                                {CANCEL_REASONS.map(reason => (
                                    <button
                                        key={reason}
                                        type="button"
                                        className="suggestion-btn"
                                        onClick={() => setCancelReason(reason)}
                                    >
                                        {reason}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <textarea
                            rows={3}
                            placeholder="Hoặc nhập lý do chi tiết..."
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                        />
                        <div className="modal-actions">
                            <button onClick={() => setShowCancelModal(false)} disabled={submittingCancel}>Đóng</button>
                            <button onClick={submitCancelOrder} disabled={submittingCancel}>
                                {submittingCancel ? 'Đang gửi...' : 'Gửi yêu cầu hủy'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <Footer />
            <ScrollToTop />
        </>
    );
};

export default Orders;