import { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { resetPasswordApi } from "../api/authApi";
import AuthLayoutWrapper from "../components/AuthLayoutWrapper";
import { PASSWORD_REGEX } from "../constants/regex";
import { FiEye, FiEyeOff, FiLock, FiArrowLeft } from "react-icons/fi";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [tokenError, setTokenError] = useState(false);

  useEffect(() => {
    if (!token) {
      setTokenError(true);
      setError("Token không hợp lệ hoặc thiếu.");
    } else {
      setTokenError(false);
    }
  }, [token]);

  const validate = () => {
    if (!PASSWORD_REGEX.test(password)) {
      setError(
        "Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường và số"
      );
      return false;
    }

    if (password !== confirmPassword) {
      setError("Mật khẩu nhập lại không khớp");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!token) {
      setError("Token không hợp lệ");
      return;
    }

    if (!validate()) return;

    try {
      setLoading(true);

      await resetPasswordApi(token, password);

      setLoading(false);
      setMessage("Đổi mật khẩu thành công! Đang chuyển hướng...");

      setTimeout(() => {
        navigate("/login");
      }, 2000);

    } catch (err: any) {
      setLoading(false);
      setError(
        err.response?.data?.message ||
        "Token không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu lại link mới."
      );
    }
  };

  if (tokenError) {
    return (
      <AuthLayoutWrapper>
        <div className="auth-form-modern">
          <div className="auth-greeting">
            <h2>Lỗi</h2>
          </div>
          <div className="error modern-alert">{error}</div>
          <div className="auth-options-modern auth-options-center">
            <Link to="/forgot-password" className="btn-auth-modern auth-btn-center">
              Yêu cầu link mới
            </Link>
          </div>
        </div>
      </AuthLayoutWrapper>
    );
  }

  return (
    <AuthLayoutWrapper>
      <form onSubmit={handleSubmit} className="auth-form-modern">
        <div className="auth-greeting">
          <h2>Đặt lại mật khẩu</h2>
          <p>Vui lòng nhập mật khẩu mới cho tài khoản của bạn</p>
        </div>

        {error && <div className="error modern-alert">{error}</div>}
        {message && <div className="success modern-alert">{message}</div>}

        <div className="form-fields-container show">
          <div className="input-group-modern">
            <FiLock className="input-icon-modern" />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Mật khẩu mới"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
            <button type="button" className="toggle-pwd-modern" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>

          <div className="input-group-modern">
            <FiLock className="input-icon-modern" />
            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Nhập lại mật khẩu"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={loading}
            />
            <button type="button" className="toggle-pwd-modern" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
              {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>
        </div>

        {}
        <div className="auth-info-text">
          Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường và số
        </div>

        <button
          type="submit" disabled={loading || !password || !confirmPassword} className={`btn-auth-modern ${loading ? "is-loading" : ""}`}>
          {loading ? "Đang xử lý..." : "Đổi mật khẩu"}
        </button>

        <div className="auth-options-modern auth-options-center">
          <Link to="/login" className="forgot-link-modern auth-forgot-link-with-icon">
            <FiArrowLeft /> Quay lại đăng nhập
          </Link>
        </div>
      </form>
    </AuthLayoutWrapper>
  );
};

export default ResetPassword;