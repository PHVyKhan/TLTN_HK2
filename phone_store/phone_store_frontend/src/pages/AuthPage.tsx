import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { loginApi, registerApi } from "../api/authApi";
import { useAuth } from "../context/AuthContext";
import { EMAIL_REGEX, PHONE_REGEX, PASSWORD_REGEX } from "../constants/regex";
import { FcGoogle } from "react-icons/fc";
import { FaFacebook } from "react-icons/fa";
import { FiEye, FiEyeOff, FiMail, FiLock, FiUser, FiPhone, FiArrowLeft } from "react-icons/fi";
import "../styles/auth.css";

const AuthPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const isInitialLogin = location.pathname !== "/register";
  const [isLoginMode, setIsLoginMode] = useState(isInitialLogin);

  useEffect(() => {
    setIsLoginMode(location.pathname !== "/register");
  }, [location.pathname]);

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errors, setErrors] = useState<any>({});

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [rememberMe, setRememberMe] = useState(false);

  const switchMode = (mode: 'login' | 'register') => {
    setIsLoginMode(mode === 'login');
    setErrors({});
    setSuccessMessage("");

    window.history.pushState({}, '', `/${mode}`);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev: any) => ({ ...prev, [name]: undefined }));
    if (errors.server) setErrors((prev: any) => ({ ...prev, server: undefined }));
  };

  const validate = () => {
    const newErrors: any = {};
    if (!EMAIL_REGEX.test(form.email)) newErrors.email = "Email không hợp lệ";
    if (!form.password.trim()) newErrors.password = "Vui lòng nhập mật khẩu";

    if (!isLoginMode) {
      if (!form.fullName.trim()) newErrors.fullName = "Vui lòng nhập họ tên";
      if (!PHONE_REGEX.test(form.phone)) newErrors.phone = "Số điện thoại phải gồm 10 chữ số";
      if (!PASSWORD_REGEX.test(form.password)) newErrors.password = "Mật khẩu tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và số";
      if (!form.confirmPassword) newErrors.confirmPassword = "Vui lòng nhập lại mật khẩu";
      else if (form.password !== form.confirmPassword) newErrors.confirmPassword = "Mật khẩu không khớp";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setLoading(true);
      setErrors({});
      setSuccessMessage("");

      if (isLoginMode) {
        const res = await loginApi({ email: form.email, password: form.password });
        login({
          email: res.data.email,
          role: res.data.role,
          fullName: res.data.fullName || "",
          id: res.data.id,
        });

        if (rememberMe) {

        }

        const role = res.data.role;
        const adminRoles = ["ADMIN", "SALES_STAFF", "WAREHOUSE_MANAGER", "SUPPORT_STAFF"];
        navigate(adminRoles.includes(role) ? "/admin/dashboard" : "/");

      } else {
        await registerApi({
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          password: form.password,
        });
        setLoading(false);
        setSuccessMessage("Đăng ký thành công! Đang chuyển sang trang đăng nhập...");
        setTimeout(() => switchMode('login'), 2000);
      }
    } catch (err: any) {
      setLoading(false);
      const message = err.response?.data?.message || (isLoginMode ? "Đăng nhập thất bại" : "Đăng ký thất bại");
      if (message === "Tài khoản chưa được kích hoạt") {
        setErrors({ server: "Tài khoản chưa được kích hoạt. Vui lòng kiểm tra email để kích hoạt." });
      } else if (message === "Email hoặc mật khẩu không đúng") {
        setErrors({ server: "Email hoặc mật khẩu không đúng", email: " ", password: " " });
      } else {
        setErrors({ server: message });
      }
    }
  };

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

            <div className="auth-tabs-modern">
              <button
                type="button"
                className={`auth-tab-modern ${isLoginMode ? 'active' : ''}`}
                onClick={() => switchMode('login')}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                className={`auth-tab-modern ${!isLoginMode ? 'active' : ''}`}
                onClick={() => switchMode('register')}
              >
                Đăng ký
              </button>
              <div className="tab-indicator" style={{ transform: isLoginMode ? 'translateX(0)' : 'translateX(100%)' }}></div>
            </div>

            <form onSubmit={handleSubmit} className="auth-form-modern">
              <div className="auth-greeting">
                <h2>{isLoginMode ? "Chào mừng trở lại!" : "Tạo tài khoản mới"}</h2>
                <p>{isLoginMode ? "Vui lòng đăng nhập để tiếp tục" : "Điền thông tin bên dưới để tham gia"}</p>
              </div>

              {successMessage && <div className="success modern-alert">{successMessage}</div>}
              {errors.server && <div className="error modern-alert">{errors.server}</div>}

              <div className={`form-fields-container ${isLoginMode ? 'login-view' : 'register-view'}`}>

                {}
                <div className={`animated-field ${!isLoginMode ? 'show' : 'hide'}`}>
                  <div className="input-group-modern">
                    <FiUser className="input-icon-modern" />
                    <input type="text" name="fullName" placeholder="Họ và tên" value={form.fullName} onChange={handleChange} disabled={loading} />
                  </div>
                  {errors.fullName && <p className="error-text">{errors.fullName}</p>}
                </div>

                {}
                <div className="animated-field show">
                  <div className="input-group-modern">
                    <FiMail className="input-icon-modern" />
                    <input type="email" name="email" placeholder="Email" value={form.email} onChange={handleChange} disabled={loading} autoComplete="username" />
                  </div>
                  {errors.email && errors.email !== " " && <p className="error-text">{errors.email}</p>}
                </div>

                <div className={`animated-field ${!isLoginMode ? 'show' : 'hide'}`}>
                  <div className="input-group-modern">
                    <FiPhone className="input-icon-modern" />
                    <input type="tel" name="phone" placeholder="Số điện thoại" value={form.phone} onChange={handleChange} disabled={loading} />
                  </div>
                  {errors.phone && <p className="error-text">{errors.phone}</p>}
                </div>

                <div className="animated-field show">
                  <div className="input-group-modern">
                    <FiLock className="input-icon-modern" />
                    <input type={showPassword ? "text" : "password"} name="password" placeholder="Mật khẩu" value={form.password} onChange={handleChange} disabled={loading} autoComplete={isLoginMode ? "current-password" : "new-password"} />
                    <button type="button" className="toggle-pwd-modern" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                  {errors.password && errors.password !== " " && <p className="error-text">{errors.password}</p>}
                </div>

                {}
                <div className={`animated-field ${!isLoginMode ? 'show' : 'hide'}`}>
                  <div className="input-group-modern">
                    <FiLock className="input-icon-modern" />
                    <input type={showConfirmPassword ? "text" : "password"} name="confirmPassword" placeholder="Nhập lại mật khẩu" value={form.confirmPassword} onChange={handleChange} disabled={loading} />
                    <button type="button" className="toggle-pwd-modern" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                      {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                  {errors.confirmPassword && <p className="error-text">{errors.confirmPassword}</p>}
                </div>

              </div>

              {isLoginMode && (
                <div className="auth-options-modern">
                  <label className="checkbox-modern">
                    <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                    <span className="checkmark"></span>
                    Ghi nhớ tôi
                  </label>
                  <Link to="/forgot-password" className="forgot-link-modern">Quên mật khẩu?</Link>
                </div>
              )}

              <button type="submit" disabled={loading} className={`btn-auth-modern ${loading ? 'is-loading' : ''}`}>
                {loading ? "Đang xử lý..." : (isLoginMode ? "Đăng nhập" : "Tạo tài khoản")}
              </button>

              <div className="social-divider-modern">
                <span>Hoặc tiếp tục với</span>
              </div>

              <div className="social-buttons-modern">
                <a href="http://localhost:8080/oauth2/authorization/google" className="social-btn-modern">
                  <FcGoogle className="social-icon" /> Google
                </a>
                <a href="http://localhost:8080/oauth2/authorization/facebook" className="social-btn-modern">
                  <FaFacebook className="social-icon" color="#1877F2" /> Facebook
                </a>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
