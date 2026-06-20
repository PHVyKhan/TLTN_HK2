import { Link, useNavigate } from 'react-router-dom';
import { FiStar, FiPlus } from 'react-icons/fi';
import '../styles/ProductCard.css';
import type { Product } from '../types/product';

const ProductCard = ({ product }: { product: Product }) => {
  const navigate = useNavigate();

  const originalPrice = product.price ?? 0;

  let displayPrice = originalPrice;
  let discountPercent = 0;
  let discountSource = '';

  if (product.personalDiscountPrice) {
    displayPrice = product.personalDiscountPrice;
    discountPercent = product.personalDiscountPercent ?? 0;
    discountSource = 'personal';
  } else if (product.commonDiscountPrice) {
    displayPrice = product.commonDiscountPrice;
    discountPercent = product.commonDiscountPercent ?? 0;
    discountSource = 'common';
  } else if (product.discountPrice) {
    displayPrice = product.discountPrice;
    discountPercent = product.discountPercent ?? 0;
    discountSource = 'admin';
  }

  const hasDiscount = displayPrice < originalPrice && originalPrice > 0;

  const formatPrice = (value?: number | null) => {
    if (!value || Number.isNaN(value)) return '0';
    return value.toLocaleString('vi-VN');
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(`/compare?ids=${product.id}`);
  };

  return (
    <div className="pc-card">
      <Link to={`/product/${product.id}`} className="pc-image-link">
        <img src={product.image} alt={product.name} />
        {discountPercent > 0 && (
          <div className={`pc-discount-badge ${discountSource === 'personal' ? 'personal' : discountSource === 'common' ? 'common' : 'admin'}`}>
            {discountSource === 'personal' && `Giảm  ${discountPercent}%`}
            {discountSource === 'common' && `Giảm ${discountPercent}%`}
            {discountSource === 'admin' && `Giảm ${discountPercent}%`}
          </div>
        )}
      </Link>
      <div className="pc-info">
        <Link to={`/product/${product.id}`} className="pc-name">
          {product.name}
        </Link>
        <div className="pc-price">
          {hasDiscount && (
            <span className="pc-old-price">{formatPrice(originalPrice)}đ</span>
          )}
          <span className={`pc-current-price ${discountSource === 'personal' ? 'personal-price' : discountSource === 'common' ? 'common-price' : ''}`}>
            {formatPrice(displayPrice)}đ
          </span>
        </div>

        <div className="pc-meta">
          <div className="pc-meta-row">
            <div className="pc-rating">
              <FiStar className="pc-star-filled" />
              <span className="pc-rating-score">{product.rating?.toFixed(1)}</span>
            </div>
            {product.totalStock !== undefined && (
              <div className={`pc-stock ${product.totalStock > 0 ? 'in' : 'out'}`}>
                {product.totalStock > 0 ? `Còn ${product.totalStock}` : 'Hết hàng'}
              </div>
            )}
          </div>
        </div>
        <div className="pc-actions">
          <button onClick={handleCompare} className="pc-btn-compare">
            <FiPlus /> So sánh
          </button>
          <Link to={`/product/${product.id}`} className="pc-btn-detail">
            Xem chi tiết
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;