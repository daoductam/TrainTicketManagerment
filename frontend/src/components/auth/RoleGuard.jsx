import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore.js';
import { hasAllowedRole } from './roleUtils.js';

export default function RoleGuard({ allowedRoles = [], children }) {
  const user = useAuthStore((state) => state.user);
  const role = user?.role;

  if (!hasAllowedRole(role, allowedRoles)) {
    if (children) {
      return <Navigate to="/admin-dashboard" replace />;
    }
    return <Navigate to="/admin-dashboard" replace />;
  }

  return children || <Outlet />;
}
