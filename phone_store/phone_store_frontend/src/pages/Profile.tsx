import { useEffect, useState } from 'react';
import { FiUser, FiMail, FiPhone, FiMapPin, FiUsers, FiCalendar } from 'react-icons/fi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import axiosClient from '../utils/axiosClient';
import '../styles/Profile.css';
import { useNotification } from '../context/NotificationContext';
import type { ProfileData } from '../types/profile';

const Profile = () => {
    const [profile, setProfile] = useState<ProfileData>({
        fullName: '',
        email: '',
        phone: '',
        address: '',
        gender: '',
        birthDate: ''
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const { showNotification } = useNotification();

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await axiosClient.get('/users/me');
            setProfile(res.data);
        } catch (error) {
            showNotification('error', 'Không thể tải thông tin');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setProfile(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await axiosClient.put('/users/me', profile);
            showNotification('success', 'Cập nhật thông tin thành công');
        } catch (error: any) {
            showNotification('error', error.response?.data || 'Cập nhật thất bại');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="profile-loading">Đang tải thông tin...</div>;

    const points = profile.loyaltyPoints || 0;
    const rank = profile.membershipRank || 'BRONZE';

    const rankLabel: Record<string, string> = {
        BRONZE: 'Thành viên Đồng',
        SILVER: 'Thành viên Bạc',
        GOLD: 'Thành viên Vàng',
        DIAMOND: 'Thành viên Kim cương'
    };

    const rankBenefits: Record<string, string> = {
        BRONZE: 'Tích lũy điểm khi mua sắm',
        SILVER: 'Giảm giá 1% trực tiếp mọi đơn hàng',
        GOLD: 'Giảm giá 3% trực tiếp mọi đơn hàng & Miễn phí vận chuyển',
        DIAMOND: 'Giảm giá 5% trực tiếp mọi đơn hàng & Miễn phí vận chuyển & Nhận quà sinh nhật VIP'
    };

    let nextRank = '';
    let pointsNeeded = 0;
    let progressPercent = 100;

    if (rank === 'BRONZE') {
        nextRank = 'Bạc (SILVER)';
        pointsNeeded = 100 - points;
        progressPercent = Math.min(100, Math.max(0, (points / 100) * 100));
    } else if (rank === 'SILVER') {
        nextRank = 'Vàng (GOLD)';
        pointsNeeded = 500 - points;
        progressPercent = Math.min(100, Math.max(0, ((points - 100) / 400) * 100));
    } else if (rank === 'GOLD') {
        nextRank = 'Kim cương (DIAMOND)';
        pointsNeeded = 2000 - points;
        progressPercent = Math.min(100, Math.max(0, ((points - 500) / 1500) * 100));
    }

    return (
        <>
            <Header />
            <div className="profile-wrapper">
                {}
                <div className="profile-left">
                    <div className="vip-card-container">
                        <div className={`vip-card rank-${rank}`}>
                            <div className="vip-card-header">
                                <span className="vip-logo">PhoneStore VIP</span>
                                <div className="vip-chip" />
                            </div>
                            <div className="vip-card-middle">
                                <span className="vip-rank-badge">{rankLabel[rank]}</span>
                            </div>
                            <div className="vip-card-footer">
                                <div className="vip-user-info">
                                    <span className="vip-user-name">{profile.fullName || 'KHÁCH HÀNG VIP'}</span>
                                    <span className="vip-user-points">Điểm tích lũy: <strong>{points}</strong> pts</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="vip-points-panel">
                        <div className="vip-points-title">
                            <span>Chi tiết tích lũy</span>
                            <span className="profile-points-highlight">{points} điểm</span>
                        </div>

                        {rank !== 'DIAMOND' ? (
                            <>
                                <div className="vip-progress-bg">
                                    <div className="vip-progress-fill" style={{ width: `${progressPercent}%` }} />
                                </div>
                                <div className="vip-progress-desc">
                                    Bạn cần thêm <strong>{pointsNeeded}</strong> điểm để thăng hạng <strong>{nextRank}</strong>.
                                </div>
                            </>
                        ) : (
                            <div className="vip-progress-desc profile-vip-success">
                                 Chúc mừng! Bạn đã đạt phân hạng thành viên Kim cương (DIAMOND) cao cấp nhất!
                            </div>
                        )}

                        <div className="profile-benefits-section">
                            <div className="profile-benefits-title">Quyền lợi hạng thẻ hiện tại:</div>
                            <div className="profile-benefits-text"> {rankBenefits[rank]}</div>
                        </div>
                    </div>
                </div>

                {}
                <div className="profile-right">
                    <div className="profile-card">
                        <h2>Thông tin tài khoản</h2>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label><FiUser /> <span>Họ và tên</span></label>
                                <input
                                    type="text"
                                    name="fullName"
                                    value={profile.fullName}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label><FiMail /> <span>Email</span></label>
                                <input
                                    type="email"
                                    value={profile.email}
                                    disabled
                                    className="readonly"
                                />
                            </div>
                            <div className="form-group">
                                <label><FiPhone /> <span>Số điện thoại</span></label>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={profile.phone}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label><FiMapPin /> <span>Địa chỉ</span></label>
                                <input
                                    type="text"
                                    name="address"
                                    value={profile.address}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="form-group">
                                <label><FiUsers /> <span>Giới tính</span></label>
                                <select name="gender" value={profile.gender} onChange={handleChange}>
                                    <option value="">Chọn giới tính</option>
                                    <option value="MALE">Nam</option>
                                    <option value="FEMALE">Nữ</option>
                                    <option value="OTHER">Khác</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label><FiCalendar /> <span>Ngày sinh</span></label>
                                <input
                                    type="date"
                                    name="birthDate"
                                    value={profile.birthDate || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <button type="submit" className="save-btn" disabled={saving}>
                                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
            <Footer />
        </>
    );
};

export default Profile;