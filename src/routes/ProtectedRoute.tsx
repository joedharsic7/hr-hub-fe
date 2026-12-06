import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Spinner } from '@/components/ui/Feedback';

export const RoleHomeRedirect: React.FC = () => {
  const { isAuthenticated, isLoading, isOwner, isAdmin } = useAuth();

  if (isLoading) return <Spinner fullScreen label="Restoring session..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (isOwner) return <Navigate to="/owner" replace />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  return <Navigate to="/dashboard" replace />;
};

export const ProtectedRoute: React.FC<{
  allowed?: Array<'owner' | 'admin' | 'user'>;
  children: React.ReactNode;
}> = ({ allowed, children }) => {
  const { isAuthenticated, isLoading, isOwner, isAdmin } = useAuth();

  if (isLoading) return <Spinner fullScreen label="Checking access..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const currentBucket: 'owner' | 'admin' | 'user' = isOwner
    ? 'owner'
    : isAdmin
      ? 'admin'
      : 'user';

  if (allowed && !allowed.includes(currentBucket)) {
    return <RoleHomeRedirect />;
  }

  return <>{children}</>;
};
