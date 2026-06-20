import React from 'react';
import { Link } from 'react-router-dom';
import {FiStar } from 'react-icons/fi';
import '../styles/HorizontalProductCard.css';
import type { Product } from '../types/product';

interface Props {
  product: Product;
  onRemove?: (id: number) => void;
}

const HorizontalProductCard = ({ product, onRemove }: Props) => {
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

  const formatPrice = (value: number | undefined | null) => {
    if (value == null || Number.isNaN(value)) return '0';
    return value.toLocaleString('vi-VN');
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onRemove?.(product.id);
  };

  return (
    <div className="horizontal-product-card">
      <button className="remove-btn" onClick={handleRemove} aria-label="Xoá">
        ×
      </button>
      <Link to={`/product/${product.id}`} className="card-link">
        <div className="card-image">
          <img src={product.image} alt={product.name} />
          {discountPercent > 0 && (
            <div className={`card-discount-badge ${discountSource === 'personal' ? 'personal' : discountSource === 'common' ? 'common' : 'admin'}`}>
              {discountSource === 'personal' && `Riêng ${discountPercent}%`}
              {discountSource === 'common' && `Chung ${discountPercent}%`}
              {discountSource === 'admin' && `Giảm ${discountPercent}%`}
            </div>
          )}
        </div>
        <div className="card-info">
          <h3 className="product-name">{product.name}</h3>
          <div className="product-price">
            {hasDiscount && <span className="old-price">{formatPrice(originalPrice)}₫</span>}
            <span className="current-price">{formatPrice(displayPrice)}₫</span>
          </div>

          <div className="product-rating">
            {[...Array(5)].map((_, i) => (
              <FiStar
                key={i}
                className={i < Math.floor(product.rating || 0) ? 'star-filled' : 'star-empty'}
              />
            ))}
            <span className="rating-value">({product.rating || 0})</span>
          </div>
        </div>
      </Link>
    </div>
  );
};

export default HorizontalProductCard;