import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../utils/axiosClient';
import '../../styles/admin/AdminLogin.css';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

const AdminLogin = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showNotification } = useNotification();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axiosClient.post('/auth/login', { email, password });
      const { role, fullName, email: userEmail, id } = res.data;
      if (role !== 'ADMIN' && role !== 'SALES_STAFF' && role !== 'WAREHOUSE_MANAGER' && role !== 'SUPPORT_STAFF') {
        showNotification('error', 'Tài khoản không có quyền truy cập trang quản trị');
        return;
      }

      login({ email: userEmail, role, fullName: fullName || '', id });
      navigate('/admin/dashboard');
    } catch (err: any) {
      showNotification('error', err.response?.data || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-logo">
          <img src="/images/PhoneStore.png" alt="PhoneStore" className="admin-login-brand-logo" />
          <p>Đăng nhập vào hệ thống quản trị</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="admin-form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@example.com"
              required
            />
          </div>
          <div className="admin-form-group">
            <label>Mật khẩu</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <button type="submit" className="admin-login-btn" disabled={loading}>
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
