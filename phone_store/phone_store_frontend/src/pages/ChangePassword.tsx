import { useState } from 'react';
import { FiLock, FiKey, FiEye, FiEyeOff } from 'react-icons/fi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import axiosClient from '../utils/axiosClient';
import '../styles/ChangePassword.css';
import { Link } from 'react-router-dom';
import { useNotification } from '../context/NotificationContext';

const ChangePassword = () => {
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showOld, setShowOld] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [loading, setLoading] = useState(false);
    const { showNotification } = useNotification();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            showNotification('error', 'Mật khẩu mới không khớp');
            return;
        }
        if (newPassword.length < 8) {
            showNotification('error', 'Mật khẩu phải có ít nhất 8 ký tự');
            return;
        }
        setLoading(true);
        try {
            await axiosClient.put('/users/change-password', {
                oldPassword,
                newPassword
            });
            showNotification('success', 'Đổi mật khẩu thành công');
            setOldPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (error: any) {
            showNotification('error', error.response?.data || 'Đổi mật khẩu thất bại');
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Header />
            <div className="change-password-container">
                <div className="change-password-card">
                    <h2>Đổi mật khẩu</h2>
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label><FiLock /> <span>Mật khẩu cũ</span></label>
                            <div className="password-input-wrapper">
                                <input
                                    type={showOld ? "text" : "password"}
                                    value={oldPassword}
                                    onChange={e => setOldPassword(e.target.value)}
                                    placeholder="Nhập mật khẩu hiện tại"
                                    required
                                />
                                <button
                                    type="button"
                                    className="toggle-password-btn"
                                    onClick={() => setShowOld(!showOld)}
                                >
                                    {showOld ? <FiEyeOff /> : <FiEye />}
                                </button>
                            </div>
                        </div>
                        <div className="forgot-password-link">
                            <Link to="/forgot-password">Quên mật khẩu?</Link>
                        </div>
                        <div className="form-group">
                            <label><FiKey /> <span>Mật khẩu mới</span></label>
                            <div className="password-input-wrapper">
                                <input
                                    type={showNew ? "text" : "password"}
                                    value={newPassword}
                                    onChange={e => setNewPassword(e.target.value)}
                                    placeholder="Nhập mật khẩu mới (ít nhất 8 ký tự)"
                                    required
                                />
                                <button
                                    type="button"
                                    className="toggle-password-btn"
                                    onClick={() => setShowNew(!showNew)}
                                >
                                    {showNew ? <FiEyeOff /> : <FiEye />}
                                </button>
                            </div>
                        </div>
                        <div className="form-group">
                            <label><FiKey /> <span>Xác nhận mật khẩu mới</span></label>
                            <div className="password-input-wrapper">
                                <input
                                    type={showConfirm ? "text" : "password"}
                                    value={confirmPassword}
                                    onChange={e => setConfirmPassword(e.target.value)}
                                    placeholder="Xác nhận lại mật khẩu mới"
                                    required
                                />
                                <button
                                    type="button"
                                    className="toggle-password-btn"
                                    onClick={() => setShowConfirm(!showConfirm)}
                                >
                                    {showConfirm ? <FiEyeOff /> : <FiEye />}
                                </button>
                            </div>
                        </div>
                        <button type="submit" className="change-btn" disabled={loading}>
                            {loading ? 'Đang xử lý...' : 'Đổi mật khẩu'}
                        </button>
                    </form>
                </div>
            </div>
            <Footer />
        </>
    );
};

export default ChangePassword;