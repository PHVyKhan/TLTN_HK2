import { useParams, Link } from 'react-router-dom';
import axiosClient from '../utils/axiosClient';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { FiCheckCircle, FiClock, FiTruck, FiPackage, FiMapPin, FiArrowLeft, FiXCircle, FiCreditCard, FiRefreshCw, FiDollarSign } from 'react-icons/fi';
import '../styles/OrderDetail.css';
import React, { useEffect, useState } from 'react';
import { useNotification } from '../context/NotificationContext';
import type { Order } from '../types/order';
import { CANCEL_REASONS, RETURN_REASONS } from '../constants/returnReasons';

const OrderDetail = () => {
    const { id } = useParams<{ id: string }>();
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const { showNotification, showConfirm } = useNotification();

    const getStatusLabel = (status: string) => {
        const map: Record<string, string> = {
            PENDING: 'Chờ xác nhận',
            PENDING_PAYMENT: 'Chờ thanh toán',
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

    const getPaymentStatusLabel = (status: string) => {
        const map: Record<string, string> = {
            PENDING: 'Chờ thanh toán',
            PAID: 'Đã thanh toán',
            FAILED: 'Thanh toán thất bại',
            REFUNDED: 'Đã hoàn tiền VNPay',
            REFUND_FAILED: 'Hoàn tiền VNPay thất bại — cần xử lý thủ công',
        };
        return map[status] || status;
    };

    const getPaymentMethodLabel = (method: string) => {
        const map: Record<string, string> = {
            COD: 'Nhận hàng thanh toán (COD)',
            VNPAY: 'Thanh toán trực tuyến VNPay'
        };
        return map[method] || method;
    };

    const [showCancelModal, setShowCancelModal] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const [submittingCancel, setSubmittingCancel] = useState(false);

    const [showReturnModal, setShowReturnModal] = useState(false);
    const [returnReason, setReturnReason] = useState('');
    const [submittingReturn, setSubmittingReturn] = useState(false);
    const [returnEvidenceUrls, setReturnEvidenceUrls] = useState<string[]>([]);
    const [refundAccountName, setRefundAccountName] = useState('');
    const [refundPhone, setRefundPhone] = useState('');
    const [refundBankName, setRefundBankName] = useState('');
    const [refundAccountNumber, setRefundAccountNumber] = useState('');
    const [uploadingEvidence, setUploadingEvidence] = useState(false);

    const [showChangePaymentModal, setShowChangePaymentModal] = useState(false);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('COD');
    const [submittingPaymentChange, setSubmittingPaymentChange] = useState(false);
    const [timeoutCountdown, setTimeoutCountdown] = useState<number | null>(null);

    useEffect(() => {
        fetchOrder();
    }, [id]);

    useEffect(() => {
        if (!order || order.orderStatus !== 'PENDING_PAYMENT' || !order.paymentExpiredAt) return;

        const interval = setInterval(() => {
            const expiryTime = new Date(order.paymentExpiredAt!).getTime();
            const now = Date.now();
            const remaining = Math.max(0, expiryTime - now);
            setTimeoutCountdown(Math.ceil(remaining / 1000));

            if (remaining <= 0) {
                clearInterval(interval);
                fetchOrder();
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [order?.orderStatus, order?.paymentExpiredAt]);

    const fetchOrder = async () => {
        try {
            const res = await axiosClient.get(`/orders/${id}`);
            setOrder(res.data);
        } catch (error: any) {
            showNotification('error', error.response?.data || 'Không thể tải thông tin đơn hàng');
        } finally {
            setLoading(false);
        }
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

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'PENDING': return <FiClock />;
            case 'PROCESSING': return <FiPackage />;
            case 'SHIPPED': return <FiTruck />;
            case 'DELIVERED': return <FiCheckCircle />;
            default: return <FiMapPin />;
        }
    };

    const handleCancelOrder = () => {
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
            await axiosClient.put(`/orders/cancel/${order!.id}?reason=${encodeURIComponent(cancelReason)}`);
            showNotification('success', 'Hủy đơn hàng thành công');
            setShowCancelModal(false);
            fetchOrder();
        } catch (error: any) {
            showNotification('error', error.response?.data || 'Hủy đơn thất bại');
        } finally {
            setSubmittingCancel(false);
        }
    };

    const handleEvidenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        let newUrls = [...returnEvidenceUrls];
        let imageCount = newUrls.filter(url => !url.match(/\.(mp4|mov|avi|webm)$/i)).length;
        let videoCount = newUrls.filter(url => url.match(/\.(mp4|mov|avi|webm)$/i)).length;

        setUploadingEvidence(true);

        for (const file of files) {
            const isImage = file.type.startsWith('image/');
            const isVideo = file.type.startsWith('video/');

            if (!isImage && !isVideo) {
                showNotification('error', `File ${file.name} không hợp lệ!`);
                continue;
            }
            if (isImage && imageCount >= 5) {
                showNotification('error', 'Tối đa 5 ảnh!');
                continue;
            }
            if (isVideo && videoCount >= 1) {
                showNotification('error', 'Tối đa 1 video!');
                continue;
            }
            if (isVideo && file.size > 15 * 1024 * 1024) {
                showNotification('error', `Video ${file.name} vượt quá 15MB!`);
                continue;
            }

            const formData = new FormData();
            formData.append('file', file);

            try {
                const res = await axiosClient.post('/orders/return-request/upload', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                newUrls.push(res.data.url);
                if (isImage) imageCount++;
                if (isVideo) videoCount++;
                showNotification('success', 'Tải lên minh chứng thành công!');
            } catch (err: any) {
                showNotification('error', err.response?.data || `Lỗi khi tải lên file ${file.name}`);
            }
        }
        
        setReturnEvidenceUrls(newUrls);
        setUploadingEvidence(false);
        e.target.value = '';
    };

    const handleRequestReturn = () => {
        setReturnReason('');
        setReturnEvidenceUrls([]);
        setRefundAccountName('');
        setRefundPhone('');
        setRefundBankName('');
        setRefundAccountNumber('');
        setShowReturnModal(true);
    };

    const submitReturnRequest = async () => {
        if (!returnReason.trim()) {
            showNotification('error', 'Vui lòng nhập lý do trả hàng');
            return;
        }
        if (returnEvidenceUrls.length === 0) {
            showNotification('error', 'Bắt buộc phải tải lên ảnh hoặc video minh chứng');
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
                orderId: order!.id,
                reason: returnReason,
                returnEvidenceUrl: returnEvidenceUrls.join(','),
                refundAccountName,
                refundPhone,
                refundBankName,
                refundAccountNumber
            });
            showNotification('success', 'Yêu cầu trả hàng đã được gửi');
            setShowReturnModal(false);
            fetchOrder();
        } catch (error: any) {
            showNotification('error', error.response?.data || 'Gửi yêu cầu thất bại');
        } finally {
            setSubmittingReturn(false);
        }
    };

    const canRequestReturn = () => {
        if (!order) return false;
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

    const formatCountdown = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleRetryPayment = async () => {
        if (!order) return;
        try {
            const res = await axiosClient.post(`/orders/${order.id}/retry-payment`);
            if (res.data.paymentUrl) {
                showNotification('success', 'Đang chuyển hướng đến VNPay...');
                window.location.href = res.data.paymentUrl;
            }
        } catch (error: any) {
            showNotification('error', error.response?.data || 'Không thể lấy link thanh toán');
        }
    };

    const handleChangePaymentMethod = () => {
        setSelectedPaymentMethod('COD');
        setShowChangePaymentModal(true);
    };

    const submitChangePaymentMethod = async () => {
        if (!order) return;
        setSubmittingPaymentChange(true);
        try {
            await axiosClient.put(`/orders/${order.id}/change-payment-method`, {
                paymentMethod: selectedPaymentMethod
            });
            showNotification('success', `Đổi sang phương thức ${selectedPaymentMethod === 'COD' ? 'Nhận tiền khi giao' : 'VNPay'} thành công`);
            setShowChangePaymentModal(false);
            fetchOrder();
        } catch (error: any) {
            showNotification('error', error.response?.data || 'Không thể thay đổi phương thức thanh toán');
        } finally {
            setSubmittingPaymentChange(false);
        }
    };

    const handleCancelPendingPayment = () => {
        if (!order) return;
        showConfirm({
            title: 'Hủy đơn hàng',
            message: 'Bạn có chắc muốn hủy đơn hàng này? Hàng sẽ được hoàn lại kho và voucher sẽ được hoàn lại.',
            confirmText: 'Xác nhận hủy',
            cancelText: 'Đóng',
            onConfirm: async () => {
                try {
                    await axiosClient.put(`/orders/${order.id}/cancel-pending-payment`);
                    showNotification('success', 'Hủy đơn hàng thành công');
                    fetchOrder();
                } catch (error: any) {
                    showNotification('error', error.response?.data || 'Không thể hủy đơn hàng');
                }
            }
        });
    };

    const getReturnStatusText = (status?: string) => {
        switch (status) {
            case 'PENDING':
                return (
                    <span className="od-flex-center-6">
                        <FiClock className="text-warning" /> Yêu cầu trả hàng đang chờ duyệt
                    </span>
                );
            case 'APPROVED':
                return (
                    <span className="od-flex-center-6">
                        <FiCheckCircle className="text-success" /> Yêu cầu trả hàng được chấp nhận
                    </span>
                );
            case 'REJECTED':
                return (
                    <span className="od-flex-center-6">
                        <FiXCircle className="text-danger" /> Yêu cầu trả hàng bị từ chối
                    </span>
                );
            default: return null;
        }
    };

    if (loading) return <div>Đang tải...</div>;
    if (!order) return <div>Không tìm thấy đơn hàng</div>;

    const isCancelled = order.orderStatus === 'CANCELLED';
    const canCancel = !isCancelled && (order.orderStatus === 'PENDING' || order.orderStatus === 'PROCESSING');
    const isShipped = !!order.shippedAt;
    const isDelivered = !!order.deliveredAt;
    const isProcessed = order.orderStatus === 'PROCESSING' || isShipped || isDelivered || isCancelled;

    const isVNPay = order.paymentMethod === 'VNPAY';
    const isPendingPayment = order.orderStatus === 'PENDING_PAYMENT';

    const steps = isVNPay ? [
        { key: 'PENDING_PAYMENT', label: 'Chờ thanh toán', date: order.createdAt, completed: true },
        { key: 'PENDING', label: 'Chờ xác nhận', date: order.createdAt, completed: !isPendingPayment },
        { key: 'PROCESSING', label: 'Đã xác nhận', date: order.createdAt, completed: isProcessed && !isPendingPayment },
        { key: 'SHIPPED', label: 'Đang giao', date: order.shippedAt, completed: isShipped && !isPendingPayment },
        { key: 'DELIVERED', label: 'Đã giao', date: order.deliveredAt, completed: isDelivered && !isPendingPayment },
        { key: 'CANCELLED', label: 'Hủy đơn', icon: <FiXCircle />, date: order.cancelledAt, completed: isCancelled, isCancelStep: true, canClick: canCancel }
    ] : [
        { key: 'PENDING', label: 'Chờ xác nhận', date: order.createdAt, completed: true },
        { key: 'PROCESSING', label: 'Đã xác nhận', date: order.createdAt, completed: isProcessed },
        { key: 'SHIPPED', label: 'Đang giao', date: order.shippedAt, completed: isShipped },
        { key: 'DELIVERED', label: 'Đã giao', date: order.deliveredAt, completed: isDelivered },
        { key: 'CANCELLED', label: 'Hủy đơn', icon: <FiXCircle />, date: order.cancelledAt, completed: isCancelled, isCancelStep: true, canClick: canCancel }
    ];

    const stepIcons: Record<string, React.ReactElement> = {
        PENDING_PAYMENT: <FiCreditCard />,
        PENDING: <FiClock />,
        PROCESSING: <FiPackage />,
        SHIPPED: <FiTruck />,
        DELIVERED: <FiCheckCircle />,
    };

    return (
        <>
            <Header />
            <div className="order-detail-page">
                <div className="order-detail-container">
                    <div className="order-detail-header">
                        <Link to="/orders" className="back-icon-link" title="Quay lại">
                            <FiArrowLeft />
                        </Link>
                        <h2>Chi tiết đơn hàng</h2>
                    </div>

                    <div className="order-info">
                        <div className="order-code">Mã đơn hàng: {order.orderCode}</div>
                        <div className={`order-status ${isCancelled ? 'status-cancelled' : ''}`}>
                            <span className="order-status-icon">{getStatusIcon(order.orderStatus)}</span>
                            {getStatusLabel(order.orderStatus)}
                        </div>
                    </div>

                    <div className="timeline">
                        {steps.map((step) => (
                            <div
                                key={step.key}
                                className={`timeline-step ${step.completed ? 'completed' : ''} ${step.isCancelStep ? 'cancel-step' : ''}`}
                                onClick={() => { if (step.key === 'CANCELLED' && step.canClick) handleCancelOrder(); }}
                                style={{ cursor: step.key === 'CANCELLED' && step.canClick ? 'pointer' : 'default' }}
                            >
                                <div className="step-icon">
                                    {step.completed ? <FiCheckCircle /> : (step.icon || stepIcons[step.key] || <FiMapPin />)}
                                </div>
                                <div className="step-label">{step.label}</div>
                                {step.date && <div className="step-date">{formatDate(step.date)}</div>}
                            </div>
                        ))}
                    </div>

                    <div className="address-section">
                        <h3 className="od-flex-center-8">
                            <FiMapPin className="text-primary" /> Địa chỉ nhận hàng
                        </h3>
                        <p><strong>{order.fullName}</strong> - {order.phone}</p>
                        <p>{order.address}, {[order.wardName || order.ward, order.districtName || order.district, order.provinceName || order.province].filter(Boolean).join(', ')}</p>
                    </div>

                    <div className="products-section">
                        <h3 className="od-flex-center-8">
                            <FiPackage className="text-primary" /> Sản phẩm
                        </h3>
                        <div className="order-items">
                            {order.items.map((item) => (
                                <div key={item.id} className="order-item">
                                    <img src={item.image} alt={item.productName} />
                                    <div className="item-info">
                                        <div className="item-name">{item.productName}</div>
                                        <div className="item-specs">{item.ram ? `${item.ram}GB / ` : ''}{item.rom ? `${item.rom}GB / ` : ''}{item.color || ''}</div>
                                        <div className="item-price">{formatPrice(item.price)} x {item.quantity}</div>
                                    </div>
                                    <div className="item-total">{formatPrice(item.price * item.quantity)}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {order.returnRequested && order.returnStatus !== 'NONE' && (
                        <div className="return-request-section od-return-request-box">
                            <h3 className="od-return-request-title">
                                <FiRefreshCw className="od-spin" /> Yêu cầu trả hàng & hoàn tiền
                            </h3>
                            <div className="od-return-request-grid">
                                <div>
                                    <p className="od-margin-y-1"><strong>Trạng thái:</strong> <span style={{ fontWeight: 700, color: order.returnStatus === 'PENDING' ? '#d97706' : order.returnStatus === 'APPROVED' ? '#059669' : '#dc2626' }}>{getReturnStatusText(order.returnStatus)}</span></p>
                                    <p className="od-margin-y-1"><strong>Lý do:</strong> {order.returnReason}</p>
                                    <p className="od-margin-y-1"><strong>Ngày yêu cầu:</strong> {formatDate(order.returnRequestedAt)}</p>
                                </div>
                                {order.refundAccountNumber && (
                                    <div className="od-refund-info-box">
                                        <h4 className="od-refund-info-title">Thông tin tài khoản nhận hoàn tiền:</h4>
                                        <p className="od-margin-y-sm"><strong>Chủ tài khoản:</strong> {order.refundAccountName}</p>
                                        <p className="od-margin-y-sm"><strong>Số điện thoại:</strong> {order.refundPhone}</p>
                                        <p className="od-margin-y-sm"><strong>Ngân hàng:</strong> {order.refundBankName}</p>
                                        <p className="od-margin-y-sm"><strong>Số tài khoản:</strong> {order.refundAccountNumber}</p>
                                    </div>
                                )}
                            </div>
                            {order.returnEvidenceUrl && (
                                <div className="od-mt-4">
                                    <strong>Minh chứng đã gửi:</strong>
                                    <div className="od-evidence-container">
                                        {order.returnEvidenceUrl.split(',').map((url, idx) => {
                                            const isVid = url.toLowerCase().match(/\.(mp4|mov|avi|webm)$/);
                                            return isVid ? (
                                                <video key={idx} src={`http://localhost:8080${url}`} controls className="od-evidence-media" />
                                            ) : (
                                                <img key={idx} src={`http://localhost:8080${url}`} alt="Minh chứng" className="od-evidence-media-img" />
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="summary-section">
                        <div className="summary-row"><span>Tạm tính:</span><span>{formatPrice(order.subtotal)}</span></div>
                        <div className="summary-row"><span>Phí vận chuyển:</span><span>{formatPrice(order.shippingFee)}</span></div>
                        <div className="summary-row total"><span>Tổng cộng:</span><span>{formatPrice(order.total)}</span></div>
                        <div className="summary-row"><span>Phương thức thanh toán:</span><span>{getPaymentMethodLabel(order.paymentMethod)}</span></div>
                        <div className="summary-row"><span>Trạng thái thanh toán:</span><span>{getPaymentStatusLabel(order.paymentStatus)}</span></div>
                    </div>

                    <div className="time-info">
                        <h3 className="od-flex-center-8">
                            <FiClock className="text-primary" /> Thông tin thời gian
                        </h3>
                        <p>Thời gian đặt hàng: {formatDate(order.createdAt)}</p>
                        {order.shippedAt && <p>Thời gian bắt đầu giao: {formatDate(order.shippedAt)}</p>}
                        {order.deliveredAt && <p>Thời gian giao thành công: {formatDate(order.deliveredAt)}</p>}
                        {order.cancelledAt && <p>Thời gian hủy: {formatDate(order.cancelledAt)}</p>}
                        {order.cancelReason && <p>Lý do hủy: {order.cancelReason}</p>}
                    </div>

                    {canRequestReturn() && (
                        <div className="return-action">
                            <button onClick={handleRequestReturn} className="request-return-btn od-inline-flex-center-8">
                                <FiRefreshCw /> Yêu cầu trả hàng
                            </button>
                        </div>
                    )}

                    {order.orderStatus === 'PENDING_PAYMENT' && (
                        <div className="pending-payment-section">
                            <div className="alert-warning">
                                <h3 className="od-flex-center-8">
                                    <FiClock className="text-orange" /> Thanh toán đang chờ xử lý
                                </h3>
                                <p>Đơn hàng sẽ tự động bị hủy nếu bạn không thanh toán trong {timeoutCountdown ? formatCountdown(timeoutCountdown) : '--'}</p>
                                {order.cancelReason && <p className="cancel-reason">Lý do: {order.cancelReason}</p>}
                            </div>
                            <div className="pending-payment-actions">
                                <button onClick={handleRetryPayment} className="btn-retry-payment">
                                    <FiCreditCard className="btn-icon" /> Thanh toán VNPay
                                </button>
                                <button onClick={handleChangePaymentMethod} className="btn-change-payment">
                                    <FiRefreshCw className="btn-icon" /> Thay đổi phương thức thanh toán
                                </button>
                                <button onClick={handleCancelPendingPayment} className="btn-cancel-payment">
                                    <FiXCircle className="btn-icon" /> Hủy đơn hàng
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {showCancelModal && (
                <div className="modal-overlay" onClick={() => setShowCancelModal(false)}>
                    <div className="cancel-modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Hủy đơn hàng</h3>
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
                            <button onClick={() => setShowCancelModal(false)} disabled={submittingCancel}>Hủy</button>
                            <button onClick={submitCancelOrder} disabled={submittingCancel}>
                                {submittingCancel ? 'Đang xử lý...' : 'Xác nhận hủy'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showReturnModal && (
                <div className="modal-overlay" onClick={() => setShowReturnModal(false)}>
                    <div className="return-modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Yêu cầu trả hàng</h3>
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

                        <div className="od-mt-5">
                            <label className="od-label">
                                Minh chứng bằng hình ảnh hoặc video:
                            </label>
                            <input
                                type="file"
                                accept="image/*,video/*"
                                multiple
                                onChange={handleEvidenceUpload}
                                className="od-input"
                                disabled={uploadingEvidence}
                            />
                            {uploadingEvidence && (
                                <p className="od-help-text">
                                    Đang tải lên file minh chứng...
                                </p>
                            )}
                            {returnEvidenceUrls.length > 0 && (
                                <div className="od-upload-container">
                                    <p className="od-upload-success">
                                        <FiCheckCircle /> Đã nhận minh chứng ({returnEvidenceUrls.length}):
                                    </p>
                                    <div className="od-upload-preview-container">
                                    {returnEvidenceUrls.map((url, idx) => {
                                        const isVid = url.toLowerCase().match(/\.(mp4|mov|avi|webm)$/);
                                        return (
                                            <div key={idx} className="od-relative">
                                                {isVid ? (
                                                    <video src={`http://localhost:8080${url}`} controls className="od-preview-media" />
                                                ) : (
                                                    <img src={`http://localhost:8080${url}`} alt="Minh chứng" className="od-preview-media-img" />
                                                )}
                                                <button type="button" onClick={() => setReturnEvidenceUrls(prev => prev.filter((_, i) => i !== idx))} className="od-btn-remove-media">&times;</button>
                                            </div>
                                        );
                                    })}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="od-refund-form-container">
                            <h4 className="od-refund-form-title">
                                Thông tin nhận tiền hoàn trả:
                            </h4>
                            <div className="od-refund-form-grid">
                                <div>
                                    <label className="od-refund-label">
                                        Tên chủ tài khoản:
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="VÍ DỤ: NGUYEN VAN A"
                                        value={refundAccountName}
                                        onChange={(e) => setRefundAccountName(e.target.value.toUpperCase())}
                                        className="od-refund-input"
                                    />
                                </div>
                                <div>
                                    <label className="od-refund-label">
                                        Số điện thoại liên hệ:
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Nhập SĐT..."
                                        value={refundPhone}
                                        onChange={(e) => setRefundPhone(e.target.value)}
                                        className="od-refund-input"
                                    />
                                </div>
                                <div>
                                    <label className="od-refund-label">
                                        Tên ngân hàng:
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Ví dụ: MB Bank, Vietcombank..."
                                        value={refundBankName}
                                        onChange={(e) => setRefundBankName(e.target.value)}
                                        className="od-refund-input"
                                    />
                                </div>
                                <div>
                                    <label className="od-refund-label">
                                        Số tài khoản:
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Nhập số tài khoản..."
                                        value={refundAccountNumber}
                                        onChange={(e) => setRefundAccountNumber(e.target.value)}
                                        className="od-refund-input"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="modal-actions od-mt-6">
                            <button onClick={() => setShowReturnModal(false)} disabled={submittingReturn || uploadingEvidence}>Hủy</button>
                            <button onClick={submitReturnRequest} disabled={submittingReturn || uploadingEvidence}>
                                {submittingReturn ? 'Đang gửi...' : 'Gửi yêu cầu'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showChangePaymentModal && (
                <div className="modal-overlay" onClick={() => setShowChangePaymentModal(false)}>
                    <div className="change-payment-modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Thay đổi phương thức thanh toán</h3>
                        <div className="payment-method-options">
                            <label className="payment-option">
                                <input
                                    type="radio"
                                    name="paymentMethod"
                                    value="COD"
                                    checked={selectedPaymentMethod === 'COD'}
                                    onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                                />
                                <span className="od-flex-center-6">
                                    <FiDollarSign className="text-success" /> Nhận tiền khi giao hàng (COD)
                                </span>
                            </label>
                            <label className="payment-option">
                                <input
                                    type="radio"
                                    name="paymentMethod"
                                    value="VNPAY"
                                    checked={selectedPaymentMethod === 'VNPAY'}
                                    onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                                />
                                <span className="od-flex-center-6">
                                    <FiCreditCard className="text-primary" /> Thanh toán online VNPay
                                </span>
                            </label>
                        </div>
                        <div className="modal-actions">
                            <button onClick={() => setShowChangePaymentModal(false)} disabled={submittingPaymentChange}>Hủy</button>
                            <button onClick={submitChangePaymentMethod} disabled={submittingPaymentChange}>
                                {submittingPaymentChange ? 'Đang xử lý...' : 'Xác nhận'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <Footer />
        </>
    );
};

export default OrderDetail;