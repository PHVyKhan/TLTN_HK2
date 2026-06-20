import { useState } from "react";
import { FiMail, FiArrowLeft } from "react-icons/fi";
import { forgotPasswordApi } from "../api/authApi";
import { Link } from "react-router-dom";
import AuthLayoutWrapper from "../components/AuthLayoutWrapper";
import { EMAIL_REGEX } from "../constants/regex";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const validateEmail = () => {
    return EMAIL_REGEX.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setInfoMessage("");

    if (!validateEmail()) {
      setError("Email không hợp lệ");
      return;
    }

    try {
      setLoading(true);
      await forgotPasswordApi(email);
      setLoading(false);

      setInfoMessage(
        "Nếu email tồn tại, hệ thống đã gửi link đặt lại mật khẩu. Vui lòng kiểm tra hộp thư (cả trong spam)."
      );
      setEmail("");

    } catch (err: any) {
      setLoading(false);
      setError(err.response?.data?.message || "Có lỗi xảy ra. Vui lòng thử lại sau.");
    }
  };

  return (
    <AuthLayoutWrapper>
      {message ? (
        <div className="auth-form-modern">
          <div className="auth-greeting">
            <h2>Kiểm tra email</h2>
            <p>{message}</p>
          </div>
          <div className="auth-options-modern auth-options-center">
            <Link to="/login" className="forgot-link-modern auth-forgot-link-with-icon">
              <FiArrowLeft /> Quay lại đăng nhập
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="auth-form-modern">
          <div className="auth-greeting">
            <h2>Quên mật khẩu</h2>
            <p>Nhập email của bạn để nhận link đặt lại mật khẩu</p>
          </div>

          {infoMessage && <div className="success modern-alert">{infoMessage}</div>}

          <div className="form-fields-container show">
            <div className="input-group-modern">
              <FiMail className="input-icon-modern" />
              <input
                type="email"
                placeholder="Nhập email của bạn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>
            {error && <p className="error-text">{error}</p>}
          </div>

          <button type="submit" disabled={loading || !email} className={`btn-auth-modern ${loading ? "is-loading" : ""}`}>
            {loading ? "Đang gửi..." : "Gửi yêu cầu"}
          </button>

          <div className="auth-options-modern auth-options-center">
            <Link to="/login" className="forgot-link-modern auth-forgot-link-with-icon">
              <FiArrowLeft /> Quay lại đăng nhập
            </Link>
          </div>
        </form>
      )}
    </AuthLayoutWrapper>
  );
};

export default ForgotPassword;