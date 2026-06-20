import '../styles/ReviewProductListModal.css';
﻿
import { FiX, FiStar } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import '../styles/ReviewModal.css';
import type { ReviewOrderItem } from '../types/order';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    orderId: number;
    items: ReviewOrderItem[];
}

const ReviewProductListModal = ({ isOpen, onClose, orderId, items }: Props) => {
    const navigate = useNavigate();

    const formatPrice = (price: number) => price.toLocaleString('vi-VN') + 'đ';

    const handleSelectProduct = (item: ReviewOrderItem) => {
        if (item.reviewed) return;
        onClose();
        navigate(`/order/${orderId}/review/${item.productId}`);
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay">
            <div className="review-modal reviewproductlistmodal-auto-16">
                <div className="modal-header">
                    <h3>Chọn sản phẩm để đánh giá</h3>
                    <button className="close-btn" onClick={onClose}><FiX /></button>
                </div>
                <div className="modal-body">
                    <div className="product-list">
                        {items.map(item => (
                            <div
                                key={item.id}
                                className={`product-select-item ${item.reviewed ? 'reviewed' : ''}`}
                                onClick={() => handleSelectProduct(item)}
                                style={{ cursor: item.reviewed ? 'not-allowed' : 'pointer', opacity: item.reviewed ? 0.6 : 1 }}
                            >
                                <img src={item.image || '/images/placeholder.png'} alt={item.productName} />
                                <div className="product-info">
                                    <div className="product-name">{item.productName}</div>
                                    <div className="product-specs">
                                        {item.ram ? `${item.ram}GB / ` : ''}
                                        {item.rom ? `${item.rom}GB / ` : ''}
                                        {item.color || ''}
                                    </div>
                                    <div className="product-price">
                                        {formatPrice(item.price)} x {item.quantity}
                                    </div>
                                </div>
                                <div className="product-status">
                                    {item.reviewed ? (
                                        <span className="reviewed-badge"><FiStar /> Đã đánh giá</span>
                                    ) : (
                                        <span className="unreviewed-badge">Chưa đánh giá</span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReviewProductListModal;