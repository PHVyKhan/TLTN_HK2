import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiTrash2, FiMinus, FiPlus, FiCheckSquare, FiSquare } from 'react-icons/fi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useCart } from "../context/CartContext";
import { useNavigate } from 'react-router-dom';
import '../styles/Cart.css';
import { useNotification } from '../context/NotificationContext';

const Cart = () => {
  const { items, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const { showNotification } = useNotification();

  const formatPrice = (value: number) => value.toLocaleString('vi-VN');

  useEffect(() => {
    const currentIds = items.map(item => item.variantId);
    setSelectedIds(prev => prev.filter(id => currentIds.includes(id)));
  }, [items]);

  useEffect(() => {
    if (items.length === 0) {
      setSelectAll(false);
    } else {
      setSelectAll(selectedIds.length === items.length);
    }
  }, [selectedIds, items]);

  const toggleSelect = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map(item => item.variantId));
    }
  };

  const selectedTotal = items
    .filter(item => selectedIds.includes(item.variantId) && item.stock > 0)
    .reduce((sum, item) => sum + item.price * item.quantity, 0);
  const selectedCount = selectedIds.length;

  const handleCheckout = () => {
  if (selectedCount === 0) {
    showNotification('warning', 'Vui lòng chọn ít nhất một sản phẩm để thanh toán');
    return;
  }
  navigate('/checkout', { state: { selectedIds } });
};

  const hasOutOfStock = items.some(item => item.stock <= 0);

  if (items.length === 0) {
    return (
      <>
        <Header />
        <div className="cart-empty">
          <h2>Giỏ hàng của bạn đang trống</h2>
          <Link to="/products" className="continue-shopping">
            Tiếp tục mua sắm
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />

      <div className="cart-page">
        <div className="cart-container">
          <h1>Giỏ hàng</h1>

          <div className="cart-content">

            {}
            <div className="cart-items">

              {}
              <div className="cart-header">
                <button className="select-all-btn" onClick={toggleSelectAll}>
                  {selectAll ? <FiCheckSquare /> : <FiSquare />}
                  <span>
                    {selectAll ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                  </span>
                </button>

                <div className="cart-header-total-label">
                  Thành tiền
                </div>
              </div>

              {}
              {items.map(item => (
                <div
                  key={item.variantId}
                  className={`cart-item ${item.stock <= 0 ? 'out-of-stock' : ''}`}
                >

                  {}
                  <div className="cart-item-checkbox">
                    <button
                      className={`checkbox-btn ${selectedIds.includes(item.variantId) ? 'checked' : ''}`}
                      onClick={() => toggleSelect(item.variantId)}
                      disabled={item.stock <= 0}
                    >
                      {selectedIds.includes(item.variantId)
                        ? <FiCheckSquare />
                        : <FiSquare />}
                    </button>
                  </div>

                  {}
                  <Link to={`/product/${item.productId}`}>
                    <img
                      src={item.image}
                      alt={item.name}
                      className="cart-item-image"
                      onError={(e) => {
                        e.currentTarget.src = '/images/placeholder.png';
                      }}
                    />
                  </Link>

                  {}
                  <div className="cart-item-info">
                    <h3>{item.name}</h3>

                    <p>
                      Phân loại:
                      {item.ram ? ` ${item.ram}GB` : ' N/A'} /
                      {item.rom
                        ? (item.rom >= 1024
                          ? ` ${item.rom / 1024}TB`
                          : ` ${item.rom}GB`)
                        : ' N/A'} /
                      {item.color || ' N/A'}
                    </p>

                    <div className="cart-item-price">
                      <span className="current-price">
                        {formatPrice(item.price)}đ
                      </span>
                    </div>

                    {}
                    <div className="cart-item-actions">

                      <div className="quantity-selector">
                        <button
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                        >
                          <FiMinus />
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity + 1)
                          }
                        >
                          <FiPlus />
                        </button>
                      </div>

                      <button
                        onClick={() => removeItem(item.variantId)}
                        className="remove-item"
                      >
                        <FiTrash2 /> Xóa
                      </button>

                    </div>
                  </div>

                  {}
                  <div className="cart-item-total">
                    {formatPrice(item.price * item.quantity)}đ
                  </div>

                </div>
              ))}

            </div>

            {}
            <div className="cart-summary">
              <h2>Tổng tiền</h2>

              <div className="summary-details">
                <span>Tổng tiền ({selectedCount} sản phẩm):</span>
                <span>{formatPrice(selectedTotal)}đ</span>
              </div>

              <div className="summary-details total">
                <span>Tổng cộng:</span>
                <span>{formatPrice(selectedTotal)}đ</span>
              </div>

              <button
                className="checkout-btn"
                onClick={handleCheckout}
                disabled={hasOutOfStock}
              >
                Thanh toán ({selectedCount} sản phẩm)
              </button>

              <Link to="/products" className="continue-shopping">
                Tiếp tục mua sắm
              </Link>
            </div>

          </div>
        </div>
      </div>

      <Footer />
    </>
  );
};

export default Cart;