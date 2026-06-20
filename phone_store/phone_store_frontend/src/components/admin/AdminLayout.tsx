import '../../styles/admin/AdminLayout.css';
﻿import { useState } from 'react';
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import {
  FiGrid, FiPackage, FiShoppingBag, FiUsers, FiTag,
  FiStar, FiBarChart2, FiUserCheck, FiLogOut, FiMenu, FiChevronRight, FiActivity,
  FiHome, FiAward, FiLayers
} from 'react-icons/fi';
import '../../styles/admin/AdminLayout.css';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../NotificationBell';

const menuItems = [
  { to: '/admin/dashboard', icon: <FiGrid />, label: 'Dashboard', roles: ['ADMIN', 'SALES_STAFF', 'WAREHOUSE_MANAGER', 'SUPPORT_STAFF'] },
  { to: '/admin/products', icon: <FiPackage />, label: 'Sản phẩm', roles: ['ADMIN', 'WAREHOUSE_MANAGER'] },
  { to: '/admin/brands', icon: <FiAward />, label: 'Thương hiệu', roles: ['ADMIN', 'WAREHOUSE_MANAGER'] },
  { to: '/admin/categories', icon: <FiLayers />, label: 'Danh mục', roles: ['ADMIN', 'WAREHOUSE_MANAGER'] },
  { to: '/admin/orders', icon: <FiShoppingBag />, label: 'Đơn hàng', roles: ['ADMIN', 'SALES_STAFF', 'SUPPORT_STAFF'] },
  { to: '/admin/users', icon: <FiUsers />, label: 'Khách hàng', roles: ['ADMIN', 'SUPPORT_STAFF'] },
  { to: '/admin/vouchers', icon: <FiTag />, label: 'Voucher', roles: ['ADMIN', 'SALES_STAFF'] },
  { to: '/admin/reviews', icon: <FiStar />, label: 'Đánh giá', roles: ['ADMIN', 'SUPPORT_STAFF'] },
  { to: '/admin/reports', icon: <FiBarChart2 />, label: 'Báo cáo', roles: ['ADMIN', 'SALES_STAFF', 'WAREHOUSE_MANAGER'] },
  { to: '/admin/activity-logs', icon: <FiActivity />, label: 'Nhật ký hoạt động', roles: ['ADMIN'] },
  { to: '/admin/promotions', icon: <FiTag />, label: 'Cài đặt KM', roles: ['ADMIN'] },
  { to: '/admin/staff', icon: <FiUserCheck />, label: 'Nhân viên', roles: ['ADMIN'] },
];

const AdminLayout = () => {
  const navigate = useNavigate();
  const { user, logout: authLogout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const fullName = user?.fullName || 'Admin';
  const userRole = user?.role || '';
  const logoSrc = '/images/PhoneStore.png';

  const roleLabel: Record<string, string> = {
    ADMIN: 'Quản trị viên',
    SALES_STAFF: 'Nhân viên bán hàng',
    WAREHOUSE_MANAGER: 'Quản lý kho',
    SUPPORT_STAFF: 'Hỗ trợ khách hàng',
  };

  const handleLogout = async () => {
    await authLogout();

    navigate('/login', { replace: true, state: { fromLogout: true } });
  };

  const visibleMenuItems = menuItems.filter(item => item.roles.includes(userRole));

  return (
    <div className={`admin-layout ${sidebarOpen ? 'sidebar-open' : 'sidebar-collapsed'}`}>
      {}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header adminlayout-auto-1">
          <div className="admin-brand">
            {sidebarOpen
              ? <img src={logoSrc} alt="PhoneStore" className="admin-brand-logo" />
              : <img src={logoSrc} alt="PhoneStore" className="admin-brand-logo-sm" />
            }
          </div>
        </div>

        <nav className="admin-nav">
          {visibleMenuItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {sidebarOpen && <span className="nav-label">{item.label}</span>}
              {sidebarOpen && <FiChevronRight className="nav-arrow" />}
            </NavLink>
          ))}
        </nav>

      </aside>

      {}
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-left">
            <button className="topbar-menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <FiMenu />
            </button>
          </div>

          <div className="topbar-right">
            <NotificationBell isAdmin={true} />

            <Link to="/" className="view-site-btn">
              <FiHome /> Trang chủ
            </Link>

            <div className="topbar-user-section">
              <div className="topbar-avatar">{fullName.charAt(0).toUpperCase()}</div>
              <div className="topbar-user-info">
                <div className="topbar-user-name">{fullName}</div>
                <div className="topbar-user-role">{roleLabel[userRole] || userRole}</div>
              </div>
              <button className="topbar-logout-btn" onClick={handleLogout} title="Đăng xuất">
                <FiLogOut />
              </button>
            </div>
          </div>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
