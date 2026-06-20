import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { type ReactElement, useEffect } from "react";
import AuthPage from "./pages/AuthPage";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import OAuth2Redirect from "./pages/OAuth2Redirect";
import Home from "./pages/Home";
import ProductList from "./pages/ProductList";
import ProductDetail from "./pages/ProductDetail";
import About from "./pages/About";
import BrandsPage from "./pages/BrandsPage";
import Cart from "./pages/Cart";
import { CartProvider } from "./context/CartContext";
import Checkout from './pages/Checkout';
import PaymentResult from "./pages/PaymentResult";
import ChangePassword from "./pages/ChangePassword";
import Orders from "./pages/Orders";
import Profile from "./pages/Profile";
import OrderDetail from "./pages/OrderDetail";
import ReviewPage from "./pages/ReviewPage";
import BestSelling from "./pages/BestSelling";
import Vouchers from "./pages/Vouchers";
import MyReviews from "./pages/MyReviews";
import AddressBook from "./pages/AddressBook";
import { NotificationProvider } from './context/NotificationContext';
import NotificationContainer from './components/NotificationContainer';
import ComparePage from "./pages/ComparePage";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Chatbox from "./components/Chatbox";

import AdminLayout from "./components/admin/AdminLayout";
import AdminRoute from "./components/admin/AdminRoute";
import Dashboard from "./pages/admin/Dashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminVouchers from "./pages/admin/AdminVouchers";
import AdminReviews from "./pages/admin/AdminReviews";
import AdminStaff from "./pages/admin/AdminStaff";
import AdminReports from "./pages/admin/AdminReports";
import AdminActivityLog from "./pages/admin/AdminActivityLog";
import AdminBrands from "./pages/admin/AdminBrands";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminPromotionalSettings from "./pages/admin/AdminPromotionalSettings";

const ADMIN_ROLES = ["ADMIN", "SALES_STAFF", "WAREHOUSE_MANAGER", "SUPPORT_STAFF"];

const AuthRoute = ({ children }: { children: ReactElement }) => {
  const { isLoggedIn, isLoading, user } = useAuth();
  if (isLoading) return null;
  if (isLoggedIn) {
    if (ADMIN_ROLES.includes(user?.role || '')) {
      return <Navigate to="/admin/dashboard" replace />;
    }
    return <Navigate to="/" replace />;
  }
  return children;
};

const PrivateRoute = ({ children }: { children: ReactElement }) => {
  const { isLoggedIn, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const RoleProtectedRoute = ({ roles, children }: { roles: string[], children: ReactElement }) => {
  const { user, isLoggedIn, isLoading } = useAuth();

  if (isLoading) return null;
  if (!isLoggedIn) return <Navigate to="/login" replace />;

  if (!roles.includes(user?.role || '')) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
};

function AppRoutes() {
  
  useEffect(() => {
    const handleRoleChanged = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      const msg = detail?.newRole
        ? `Quyền tài khoản của bạn đã được admin thay đổi. Vui lòng đăng nhập lại.`
        : 'Tài khoản của bạn đã bị thay đổi quyền. Vui lòng đăng nhập lại.';

      
      alert(msg);
      window.location.href = '/login';
    };

    window.addEventListener('auth-role-changed', handleRoleChanged);
    return () => window.removeEventListener('auth-role-changed', handleRoleChanged);
  }, []);

  return (
    <NotificationProvider>
      <CartProvider>
        <NotificationContainer />
        <Chatbox />
        <Routes>
          {}
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<ProductList />} />
          <Route path="/brands" element={<BrandsPage />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/best-selling" element={<BestSelling />} />
          <Route path="/payment-result" element={<PaymentResult />} />
          <Route path="/compare" element={<ComparePage />} />

          {}
          <Route path="/cart" element={<PrivateRoute><Cart /></PrivateRoute>} />
          <Route path="/checkout" element={<PrivateRoute><Checkout /></PrivateRoute>} />
          <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
          <Route path="/orders" element={<PrivateRoute><Orders /></PrivateRoute>} />
          <Route path="/vouchers" element={<PrivateRoute><Vouchers /></PrivateRoute>} />
          <Route path="/my-reviews" element={<PrivateRoute><MyReviews /></PrivateRoute>} />
          <Route path="/address-book" element={<PrivateRoute><AddressBook /></PrivateRoute>} />
          <Route path="/change-password" element={<PrivateRoute><ChangePassword /></PrivateRoute>} />

          {}
          <Route path="/login" element={<AuthRoute><AuthPage /></AuthRoute>} />
          <Route path="/register" element={<AuthRoute><AuthPage /></AuthRoute>} />

          {}
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/order/:id" element={<OrderDetail />} />
          <Route path="/order/:orderId/review/:productId" element={<PrivateRoute><ReviewPage /></PrivateRoute>} />

          <Route path="/oauth2/redirect" element={<OAuth2Redirect />} />
          <Route path="/home" element={<Navigate to="/" replace />} />

          {}
          <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={
              <RoleProtectedRoute roles={['ADMIN', 'SALES_STAFF', 'WAREHOUSE_MANAGER', 'SUPPORT_STAFF']}>
                <Dashboard />
              </RoleProtectedRoute>
            } />
            <Route path="products" element={
              <RoleProtectedRoute roles={['ADMIN', 'WAREHOUSE_MANAGER']}>
                <AdminProducts />
              </RoleProtectedRoute>
            } />
            <Route path="orders" element={
              <RoleProtectedRoute roles={['ADMIN', 'SALES_STAFF', 'SUPPORT_STAFF']}>
                <AdminOrders />
              </RoleProtectedRoute>
            } />
            <Route path="users" element={
              <RoleProtectedRoute roles={['ADMIN', 'SUPPORT_STAFF']}>
                <AdminUsers />
              </RoleProtectedRoute>
            } />
            <Route path="vouchers" element={
              <RoleProtectedRoute roles={['ADMIN', 'SALES_STAFF']}>
                <AdminVouchers />
              </RoleProtectedRoute>
            } />
            <Route path="reviews" element={
              <RoleProtectedRoute roles={['ADMIN', 'SUPPORT_STAFF']}>
                <AdminReviews />
              </RoleProtectedRoute>
            } />
            <Route path="staff" element={
              <RoleProtectedRoute roles={['ADMIN']}>
                <AdminStaff />
              </RoleProtectedRoute>
            } />
            <Route path="reports" element={
              <RoleProtectedRoute roles={['ADMIN', 'SALES_STAFF', 'WAREHOUSE_MANAGER']}>
                <AdminReports />
              </RoleProtectedRoute>
            } />
            <Route path="activity-logs" element={
              <RoleProtectedRoute roles={['ADMIN']}>
                <AdminActivityLog />
              </RoleProtectedRoute>
            } />
            <Route path="brands" element={
              <RoleProtectedRoute roles={['ADMIN', 'WAREHOUSE_MANAGER']}>
                <AdminBrands />
              </RoleProtectedRoute>
            } />
            <Route path="categories" element={
              <RoleProtectedRoute roles={['ADMIN', 'WAREHOUSE_MANAGER']}>
                <AdminCategories />
              </RoleProtectedRoute>
            } />
            <Route path="promotions" element={
              <RoleProtectedRoute roles={['ADMIN']}>
                <AdminPromotionalSettings />
              </RoleProtectedRoute>
            } />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </CartProvider>
    </NotificationProvider>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;