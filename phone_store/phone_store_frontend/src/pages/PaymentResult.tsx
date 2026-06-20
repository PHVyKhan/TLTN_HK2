import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { FiCheckCircle, FiXCircle, FiHome, FiPackage } from 'react-icons/fi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import '../styles/PaymentResult.css';
import { useCart } from '../context/CartContext';
import { useEffect } from 'react';

const PaymentResult = () => {
  const { loadCart } = useCart();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const status = searchParams.get('status');
  const [showModal, setShowModal] = useState(true);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const handleHome = () => {
    setShowModal(false);
    navigate('/');
  };

  const handleOrders = () => {
    setShowModal(false);
    navigate('/orders');
  };

  const isSuccess = status === 'success';

  return (
    <>
      <Header />
      <div className="payment-result-page">
        <div className="payment-result-container">
          {showModal && (
            <div className="result-card animate-pop">
              <div className={`result-icon ${isSuccess ? 'success' : 'failed'}`}>
                {isSuccess ? <FiCheckCircle /> : <FiXCircle />}
              </div>
              <h1 className="result-title">
                {isSuccess ? 'Thanh toán thành công!' : 'Thanh toán thất bại'}
              </h1>
              <p className="result-description">
                {isSuccess
                  ? 'Cảm ơn bạn đã mua hàng. Đơn hàng của bạn đang được xử lý.'
                  : 'Đã có lỗi xảy ra trong quá trình thanh toán. Vui lòng thử lại hoặc liên hệ hỗ trợ.'}
              </p>

              <div className="result-actions">
                <button onClick={handleHome} className="btn-result btn-home">
                  <FiHome />
                  <span>Trang chủ</span>
                </button>
                {isSuccess && (
                  <button onClick={handleOrders} className="btn-result btn-orders">
                    <FiPackage />
                    <span>Đơn hàng của bạn</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
};

export default PaymentResult;