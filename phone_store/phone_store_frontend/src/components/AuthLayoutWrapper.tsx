import React from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import "../styles/auth.css";

interface Props {
  children: React.ReactNode;
}

const AuthLayoutWrapper = ({ children }: Props) => {
  return (
    <div className="auth-page-container">
      <Link to="/" className="back-home-btn">
        <FiArrowLeft /> Quay về trang chủ
      </Link>

      <div className="auth-split-wrapper">
        {}
        <div className="auth-brand-section">
          <div className="brand-overlay"></div>
          <div className="brand-content">
            <Link to="/">
              <img src="/images/PhoneStore.png" alt="PhoneStore" className="brand-logo" />
            </Link>
            <h1>Mua Sắm Thông Minh</h1>
            <p>Khám phá hàng ngàn sản phẩm công nghệ chính hãng với mức giá tốt nhất cùng trải nghiệm tuyệt vời.</p>
          </div>
        </div>

        {}
        <div className="auth-form-section">
          <div className="auth-form-inner">
            <div className="auth-header-mobile">
              <Link to="/">
                <img src="/images/PhoneStore.png" alt="PhoneStore" className="brand-logo-mobile" />
              </Link>
            </div>

            <div className="auth-form-modern">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthLayoutWrapper;
