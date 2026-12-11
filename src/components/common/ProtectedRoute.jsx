import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SupabaseSetupNotice } from './SupabaseSetupNotice';

export function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, isConfigured, user, loading } = useAuth();
  const location = useLocation();

  if (!isConfigured) {
    return <SupabaseSetupNotice />;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-navy-800">
        Connecting to CampusTrace...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
