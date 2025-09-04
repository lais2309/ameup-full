import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';

export const useAdminAuth = () => {
  const { user, session, isLoading, userRole, roleLoading } = useAuth();
  const navigate = useNavigate();

  const isAdmin = userRole === 'admin';

  const redirectToLogin = () => {
    navigate('/login');
  };

  return {
    user,
    session,
    isAdmin,
    isLoading: isLoading || roleLoading,
    redirectToLogin,
  };
};