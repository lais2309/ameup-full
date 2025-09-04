import { useEffect } from 'react';
import { useSupplierAuth } from '@/hooks/useSupplierAuth';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

interface SupplierProtectedRouteProps {
  children: React.ReactNode;
}

const SupplierProtectedRoute = ({ children }: SupplierProtectedRouteProps) => {
  const { isSupplier, isApproved, isLoading, redirectToLogin } = useSupplierAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading) {
      if (!isSupplier) {
        redirectToLogin();
      } else if (isSupplier && isApproved === false) {
        // Supplier not approved, redirect to home with message
        navigate('/?message=awaiting-approval', { replace: true });
      }
    }
  }, [isLoading, isSupplier, isApproved, redirectToLogin]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-lg">Verificando permissões...</p>
        </div>
      </div>
    );
  }

  if (!isSupplier || isApproved === false) {
    return null; // Will redirect
  }

  return <>{children}</>;
};

export default SupplierProtectedRoute;