import { type ReactElement } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ADMIN_ROLES = ['ADMIN', 'SALES_STAFF', 'WAREHOUSE_MANAGER', 'SUPPORT_STAFF'];

const AdminRoute = ({ children }: { children: ReactElement }) => {
  const { isLoggedIn, isLoading, user } = useAuth();

  if (isLoading) return null;
  if (!isLoggedIn || !ADMIN_ROLES.includes(user?.role || '')) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

export default AdminRoute;
