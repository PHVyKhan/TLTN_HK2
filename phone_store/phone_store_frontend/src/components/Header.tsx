import '../styles/Header.css';
import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FiSearch, FiUser, FiShoppingCart, FiLogOut, FiSettings, FiShoppingBag, FiLock, FiChevronDown, FiTrendingUp, FiHome, FiSmartphone, FiGrid, FiInfo, FiStar, FiMapPin } from 'react-icons/fi';
import { HiTicket } from 'react-icons/hi2';
import '../styles/Header.css';
import axiosClient from '../utils/axiosClient';
import { useCart } from "../context/CartContext";
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const Header = () => {
  const { cartCount } = useCart();
  const { user, isLoggedIn, logout: authLogout } = useAuth();
  const displayName = user?.fullName || (user?.email ? user.email.split('@')[0] : '');
  const navigate = useNavigate();
  const location = useLocation();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const isStaff = user?.role && ['ADMIN', 'SALES_STAFF', 'WAREHOUSE_MANAGER', 'SUPPORT_STAFF'].includes(user.role);

  const [keyword, setKeyword] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!keyword.trim()) {
      setSuggestions([]);
      setShowSuggest(false);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const delay = setTimeout(async () => {
      try {
        const res = await axiosClient.get('/products/search', { params: { keyword } });
        setSuggestions(res.data);
        setShowSuggest(true);
      } catch (error) {
        console.error('Search error:', error);
        setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);
    return () => clearTimeout(delay);
  }, [keyword]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggest(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = () => {
    if (!keyword.trim()) return;
    navigate(`/products?keyword=${encodeURIComponent(keyword)}&page=0`);
    setShowSuggest(false);
  };

  const handleLogout = async () => {
    await authLogout();
    window.location.href = '/';
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="header">
      <div className="header-top-info">
        <div className="header-container">
          <div className="top-info-content">
            <span>Chào mừng bạn đến với <b>PhoneStore</b></span>
            <div className="top-info-links">
              <a href="tel:19001234">Hotline: <b>1900 1234</b></a>
              <span className="divider">|</span>
              <Link to="/brands">Hệ thống cửa hàng</Link>
            </div>
          </div>
        </div>
      </div>
      <div className="header-container">
        
        <div className="header-top-bar">
          <div className="logo-section">
            <Link to="/" className="logo-link">
              <img src="/images/PhoneStore.png" alt="PhoneStore" className="logo-img" />
              <span className="logo-text">PhoneStore</span>
            </Link>
          </div>

          <div className="search-section">
            <div className="search-wrapper" ref={searchRef}>
              <input
                type="text"
                placeholder="Tìm kiếm sản phẩm"
                className="search-input"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onFocus={() => keyword && setShowSuggest(true)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearchSubmit()}
              />
              <button className="search-btn" onClick={handleSearchSubmit}>
                <FiSearch />
              </button>

              {showSuggest && keyword.trim() && (
                <div className="search-suggest">
                  <div className="suggest-search-all" onClick={handleSearchSubmit}>
                    {isSearching ? 'Đang tìm...' : `Tìm "${keyword}"`}
                  </div>
                  {isSearching ? (
                    <div className="suggest-item header-auto-9">Đang tải...</div>
                  ) : suggestions.length > 0 ? (
                    suggestions.slice(0, 10).map((item) => (
                      <Link key={item.id} to={`/product/${item.id}`} className="suggest-item" onClick={() => setShowSuggest(false)}>
                        <img src={item.image || '/images/placeholder.png'} alt={item.name} />
                        <div>
                          <p>{item.name}</p>
                          <span>{(item.discountPrice || item.price)?.toLocaleString('vi-VN')}đ</span>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="suggest-item">Không tìm thấy sản phẩm</div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="header-actions">
            {isLoggedIn && <NotificationBell isAdmin={false} />}

            {isLoggedIn ? (
              <div className="user-menu-wrapper" ref={userMenuRef}>
                <button
                  className={`action-item user-btn ${showUserMenu ? 'active' : ''}`}
                  onClick={() => setShowUserMenu(!showUserMenu)}
                >
                  <FiUser />
                  <span className="action-label">{displayName}</span>
                  <FiChevronDown className={showUserMenu ? 'rotate' : ''} />
                </button>
                {showUserMenu && (
                  <div className="user-dropdown">
                    <Link to="/profile" onClick={() => setShowUserMenu(false)}>
                      <FiSettings /> Thông tin tài khoản
                    </Link>
                    <Link to="/orders" onClick={() => setShowUserMenu(false)}>
                      <FiShoppingBag /> Đơn hàng của bạn
                    </Link>
                    <Link to="/address-book" onClick={() => setShowUserMenu(false)}>
                      <FiMapPin /> Sổ địa chỉ
                    </Link>
                    <Link to="/vouchers" onClick={() => setShowUserMenu(false)}>
                      <HiTicket /> Voucher
                    </Link>
                    <Link to="/my-reviews" onClick={() => setShowUserMenu(false)}>
                      <FiStar /> Đánh giá của bạn
                    </Link>
                    <Link to="/change-password" onClick={() => setShowUserMenu(false)}>
                      <FiLock /> Đổi mật khẩu
                    </Link>

                    {isStaff && (
                      <Link to="/admin/dashboard" onClick={() => setShowUserMenu(false)} className="admin-menu-item">
                        <FiGrid /> Quản trị
                      </Link>
                    )}

                    <button onClick={handleLogout} className="logout-menu-item">
                      <FiLogOut /> Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="action-item">
                <FiUser /> <span>Đăng nhập</span>
              </Link>
            )}

            <Link to="/cart" className="action-item cart-action">
              <div className="cart-icon-wrapper">
                <FiShoppingCart />
                {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
              </div>
              <span>Giỏ hàng</span>
            </Link>
          </div>
        </div>

        
        <div className="header-bottom-bar">
          <nav className="nav-menu">
            <Link to="/" className={`${isActive('/') ? 'active' : ''} nav-item`}>
              <FiHome /> <span>Trang chủ</span>
            </Link>
            <Link to="/products" className={`${isActive('/products') ? 'active' : ''} nav-item`}>
              <FiSmartphone /> <span>Sản phẩm</span>
            </Link>
            <Link to="/brands" className={`${isActive('/brands') ? 'active' : ''} nav-item`}>
              <FiGrid /> <span>Thương hiệu</span>
            </Link>
            <Link to="/best-selling" className={`${isActive('/best-selling') ? 'active' : ''} nav-item`}>
              <FiTrendingUp /> <span>Bán chạy</span>
            </Link>
            <Link to="/about" className={`${isActive('/about') ? 'active' : ''} nav-item`}>
              <FiInfo /> <span>Giới thiệu</span>
            </Link>
          </nav>
        </div>
      </div>

    </header>
  );
};

export default Header;