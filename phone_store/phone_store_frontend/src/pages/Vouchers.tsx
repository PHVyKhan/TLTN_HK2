import { useState, useEffect } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import axiosClient from '../utils/axiosClient';
import { FiTag, FiTruck, FiSmartphone, FiGrid } from 'react-icons/fi';
import { HiTicket } from 'react-icons/hi2';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import { parseAnyDate, formatDateOnly } from '../utils/dateUtils';
import type { Voucher, SavedVoucher } from '../types/voucher';
import ScrollToTop from '../components/ScrollToTop';
import '../styles/Vouchers.css';

const rankWeights: Record<string, number> = { BRONZE: 0, SILVER: 1, GOLD: 2, DIAMOND: 3 };
const rankLabels: Record<string, string> = { BRONZE: 'Đồng', SILVER: 'Bạc', GOLD: 'Vàng', DIAMOND: 'Kim Cương' };

const Vouchers = () => {
    const { isLoggedIn } = useAuth();
    const { showNotification } = useNotification();

    const [featuredVouchers, setFeaturedVouchers] = useState<Voucher[]>([]);
    const [savedVouchers, setSavedVouchers] = useState<SavedVoucher[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'featured' | 'my'>('featured');
    const [subTab, setSubTab] = useState<'GENERAL' | 'FREE_SHIP' | 'PRODUCT'>('GENERAL');
    const [savingVoucherId, setSavingVoucherId] = useState<number | null>(null);
    const [currentUserRank, setCurrentUserRank] = useState<string>('BRONZE');

    const fetchUserProfile = async () => {
        if (!isLoggedIn) return;
        try {
            const res = await axiosClient.get('/users/me');
            if (res.data && res.data.membershipRank) {
                setCurrentUserRank(res.data.membershipRank.toUpperCase());
            }
        } catch (error) {
            console.error('Lỗi tải thông tin cá nhân', error);
        }
    };

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            await Promise.all([fetchFeaturedVouchers(), fetchSavedVouchers(), fetchUserProfile()]);
            setLoading(false);
        };
        fetchData();
    }, [isLoggedIn]);

    const fetchFeaturedVouchers = async () => {
        try {
            const res = await axiosClient.get('/vouchers');
            setFeaturedVouchers(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            console.error('Lỗi tải voucher nổi bật', error);
        }
    };

    const fetchSavedVouchers = async () => {
        if (!isLoggedIn) return;
        try {
            const res = await axiosClient.get('/vouchers/saved');
            setSavedVouchers(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            console.error('Lỗi tải voucher đã lưu', error);
        }
    };

    const getVoucherDetail = (voucherId: number): Voucher | undefined => {
        return featuredVouchers.find(v => v.id === voucherId);
    };

    const getSavedStatus = (voucherId: number): 'saved' | 'used' | 'expired' | null => {
        const saved = savedVouchers.find(sv => sv.voucherId === voucherId);
        if (!saved) return null;

        const voucherDetail = getVoucherDetail(voucherId);

        
        if (voucherDetail?.isRankVoucher) {
            const currentMonth = new Date().toISOString().slice(0, 7); 
            const maxPerMonth = voucherDetail.maxUsagePerUserPerMonth ?? 1;
            let usedThisMonth = 0;
            if (saved.usageMonth === currentMonth) {
                usedThisMonth = saved.monthlyUsageCount ?? 0;
            }
            if (usedThisMonth >= maxPerMonth) return 'used';
            return 'saved';
        }

        if (saved.isUsed) return 'used';
        const parsedEndDate = parseAnyDate(voucherDetail?.endDate);
        if (parsedEndDate && parsedEndDate < new Date()) {
            return 'expired';
        }
        return 'saved';
    };

    const isExpired = (voucher: Voucher) => {
        const parsedEndDate = parseAnyDate(voucher.endDate);
        if (parsedEndDate && parsedEndDate < new Date()) return true;
        return false;
    };

    const isOutOfStock = (voucher: Voucher) => {
        if (voucher.quantity !== undefined && voucher.used !== undefined && voucher.used >= voucher.quantity) return true;
        return false;
    };

    const handleSaveVoucher = async (voucherId: number) => {
        if (!isLoggedIn) {
            showNotification('error', 'Vui lòng đăng nhập để lưu voucher');
            return;
        }
        setSavingVoucherId(voucherId);
        try {
            await axiosClient.post(`/vouchers/save/${voucherId}`);
            showNotification('success', 'Đã lưu voucher thành công');
            await fetchSavedVouchers();
            await fetchFeaturedVouchers();
        } catch (error: any) {
            const msg = error.response?.data;
            if (msg === 'Đã lưu voucher') showNotification('error', 'Voucher đã được lưu trước đó');
            else showNotification('error', msg || 'Lưu thất bại');
        } finally {
            setSavingVoucherId(null);
        }
    };

    const formatPrice = (price: number) => price.toLocaleString('vi-VN') + 'đ';

    const formatDiscount = (v: Voucher) => {
        if (v.discountType === 'PERCENT') {
            return `Giảm ${v.discount}%` + (v.maxDiscount ? ` (tối đa ${formatPrice(v.maxDiscount)})` : '');
        }
        return `Giảm ${formatPrice(v.discount)}`;
    };

    const getStatusUI = (voucher: Voucher) => {
        const savedStatus = getSavedStatus(voucher.id);
        const expired = isExpired(voucher);
        const outOfStock = isOutOfStock(voucher);

        if (savedStatus === 'used') return { text: 'Đã dùng', class: 'used' };
        if (savedStatus === 'saved') return { text: 'Đã lưu', class: 'saved' };
        if (expired || outOfStock) return { text: 'Hết hạn', class: 'expired' };
        return null;
    };

    const getVoucherBadge = (voucher: Voucher) => {
        switch (voucher.voucherType) {
            case 'FREE_SHIP': return { text: 'Miễn ship', icon: <FiTruck />, class: 'badge-ship' };
            case 'BRAND': return { text: 'Thương hiệu', icon: <FiTag />, class: 'badge-brand' };
            case 'CATEGORY': return { text: 'Danh mục', icon: <FiGrid />, class: 'badge-category' };
            case 'PRODUCT': return { text: 'Sản phẩm', icon: <FiSmartphone />, class: 'badge-product' };
            default: return { text: 'Giảm giá', icon: <HiTicket />, class: 'badge-general' };
        }
    };

    const renderVoucherItem = (voucher: Voucher, type: 'featured' | 'saved') => {
        const savedStatus = getSavedStatus(voucher.id);
        const expired = isExpired(voucher);
        const outOfStock = isOutOfStock(voucher);

        const reqRank = voucher.requiredRank ? voucher.requiredRank.toUpperCase() : '';
        const isRankLocked = isLoggedIn && reqRank && (rankWeights[currentUserRank] || 0) < (rankWeights[reqRank] || 0);

        const isDisabled = expired || outOfStock || (type === 'saved') || savedStatus === 'used' || isRankLocked;

        let saveButtonText = 'Lưu voucher';
        if (isRankLocked) saveButtonText = ` Cần hạng ${rankLabels[reqRank]}`;
        else if (savedStatus === 'saved') saveButtonText = 'Đã lưu';
        else if (savedStatus === 'used') saveButtonText = 'Đã dùng';
        else if (expired || outOfStock) saveButtonText = 'Hết hạn';

        const badge = getVoucherBadge(voucher);
        const statusUI = getStatusUI(voucher);

        return (
            <div key={voucher.id} className={`v-item ${expired || outOfStock ? 'expired' : ''}`}>
                <div className="v-left">
                    <div className={`v-icon-wrap ${badge.class}`}>
                        {badge.icon}
                    </div>
                    <div className="v-type-text">{badge.text}</div>
                </div>
                <div className="v-right">
                    <div className="v-header">
                        <span className="v-code">{voucher.code}</span>
                        {reqRank && (
                            <span className="v-rank-badge" style={{
                                background: reqRank === 'DIAMOND'
                                    ? 'linear-gradient(135deg, #06b6d4, #3b82f6)'
                                    : reqRank === 'GOLD'
                                    ? 'linear-gradient(135deg, #fbbf24, #f59e0b)'
                                    : 'linear-gradient(135deg, #94a3b8, #64748b)',
                                color: '#ffffff',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: '9999px',
                                marginLeft: '8px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                            }}>
                                {reqRank === 'DIAMOND' ? '' : ''} Đặc quyền {rankLabels[reqRank]}
                            </span>
                        )}
                        {statusUI && <span className={`v-status-badge ${statusUI.class}`}>{statusUI.text}</span>}
                    </div>
                    <div className="v-discount">{formatDiscount(voucher)}</div>
                    <div className="v-condition">Đơn tối thiểu {formatPrice(voucher.minOrder)}</div>
                    <div className="v-footer">
                        <div className="v-meta">
                            {voucher.endDate && (
                                <span>HSD: {formatDateOnly(voucher.endDate)}</span>
                            )}
                            
                            {voucher.isRankVoucher && voucher.maxUsagePerUserPerMonth && (() => {
                                const saved = savedVouchers.find(sv => sv.voucherId === voucher.id);
                                if (!saved) return null;
                                const currentMonth = new Date().toISOString().slice(0, 7);
                                const usedThisMonth = saved.usageMonth === currentMonth ? (saved.monthlyUsageCount ?? 0) : 0;
                                const remaining = voucher.maxUsagePerUserPerMonth - usedThisMonth;
                                return (
                                    <span style={{ color: remaining > 0 ? '#10b981' : '#ef4444', fontWeight: 600 }}>
                                        {' '}• Còn {remaining}/{voucher.maxUsagePerUserPerMonth} lượt tháng này
                                    </span>
                                );
                            })()}
                            
                            {!voucher.isRankVoucher && voucher.quantity && voucher.used !== undefined && (
                                <span> • Còn {voucher.quantity - voucher.used} lượt</span>
                            )}
                        </div>
                        {type === 'featured' && (
                            <button
                                className={`v-save-btn ${isRankLocked ? 'locked' : ''}`}
                                onClick={() => {
                                    if (isRankLocked) {
                                        showNotification('error', `Ưu đãi đặc quyền này chỉ dành cho thành viên hạng ${rankLabels[reqRank]} trở lên. Bạn hãy tích cực mua sắm để nâng hạng nhé!`);
                                    } else {
                                        handleSaveVoucher(voucher.id);
                                    }
                                }}
                                disabled={(isDisabled && !isRankLocked) || savingVoucherId === voucher.id}
                                style={isRankLocked ? {
                                    background: 'rgba(255, 255, 255, 0.15)',
                                    backdropFilter: 'blur(8px)',
                                    border: '1px solid rgba(0, 0, 0, 0.1)',
                                    color: '#4b5563',
                                    fontWeight: 600,
                                    boxShadow: 'inset 0 1px 0 0 rgba(255, 255, 255, 0.5)'
                                } : undefined}
                            >
                                {savingVoucherId === voucher.id ? 'Đang lưu...' : saveButtonText}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    const filteredVouchers = featuredVouchers.filter(v => {
        if (subTab === 'GENERAL') return v.voucherType === 'GENERAL';
        if (subTab === 'FREE_SHIP') return v.voucherType === 'FREE_SHIP';
        if (subTab === 'PRODUCT') return ['BRAND', 'CATEGORY', 'PRODUCT'].includes(v.voucherType);
        return true;
    });

    const filteredSavedVouchers = savedVouchers.filter(saved => {
        const voucher = getVoucherDetail(saved.voucherId);
        if (!voucher) return false;
        if (subTab === 'GENERAL') return voucher.voucherType === 'GENERAL';
        if (subTab === 'FREE_SHIP') return voucher.voucherType === 'FREE_SHIP';
        if (subTab === 'PRODUCT') return ['BRAND', 'CATEGORY', 'PRODUCT'].includes(voucher.voucherType);
        return true;
    });

    return (
        <>
            <Header />
            <div className="vouchers-page">
                <div className="v-container">
                    <h2 className="v-title">Kho Voucher</h2>

                    <div className="v-tabs">
                        <button
                            className={`v-tab ${activeTab === 'featured' ? 'active' : ''}`}
                            onClick={() => setActiveTab('featured')}
                        >
                            <FiTag /> Voucher đang có
                        </button>
                        <button
                            className={`v-tab ${activeTab === 'my' ? 'active' : ''}`}
                            onClick={() => setActiveTab('my')}
                        >
                            <HiTicket /> Voucher của tôi
                        </button>
                    </div>

                    <div className="v-sub-tabs">
                        <button
                            className={`v-sub-tab ${subTab === 'GENERAL' ? 'active' : ''}`}
                            onClick={() => setSubTab('GENERAL')}
                        >
                            Theo đơn hàng
                        </button>
                        <button
                            className={`v-sub-tab ${subTab === 'FREE_SHIP' ? 'active' : ''}`}
                            onClick={() => setSubTab('FREE_SHIP')}
                        >
                            Miễn phí vận chuyển
                        </button>
                        <button
                            className={`v-sub-tab ${subTab === 'PRODUCT' ? 'active' : ''}`}
                            onClick={() => setSubTab('PRODUCT')}
                        >
                            Theo sản phẩm
                        </button>
                    </div>

                    {loading ? (
                        <div className="v-loading">Đang tải voucher...</div>
                    ) : (
                        <div className="v-list">
                            {activeTab === 'featured' ? (
                                filteredVouchers.length === 0 ? (
                                    <div className="v-empty">Hiện không có voucher nào khả dụng.</div>
                                ) : (
                                    filteredVouchers.map(v => renderVoucherItem(v, 'featured'))
                                )
                            ) : (
                                filteredSavedVouchers.length === 0 ? (
                                    <div className="v-empty">Bạn chưa lưu voucher nào trong mục này.</div>
                                ) : (
                                    filteredSavedVouchers.map(saved => {
                                        const voucher = getVoucherDetail(saved.voucherId);
                                        return voucher ? renderVoucherItem(voucher, 'saved') : null;
                                    })
                                )
                            )}
                        </div>
                    )}
                </div>
            </div>
            <Footer />
            <ScrollToTop />
        </>
    );
};

export default Vouchers;
