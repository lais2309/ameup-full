import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useSupplierAuth = () => {
  const { user, session, isLoading, userRole, roleLoading } = useAuth();
  const navigate = useNavigate();
  const [isApproved, setIsApproved] = useState<boolean | null>(null);
  const [approvalLoading, setApprovalLoading] = useState(true);

  const isSupplier = userRole === 'supplier';

  // Check if supplier is approved
  useEffect(() => {
    const checkApprovalStatus = async () => {
      if (user && isSupplier) {
        try {
          const { data, error } = await supabase
            .from('suppliers')
            .select('is_approved')
            .eq('user_id', user.id)
            .single();

          if (error) {
            console.error('Error checking approval status:', error);
            setIsApproved(false);
          } else {
            setIsApproved(data?.is_approved || false);
          }
        } catch (error) {
          console.error('Error checking approval status:', error);
          setIsApproved(false);
        }
      } else {
        setIsApproved(null);
      }
      setApprovalLoading(false);
    };

    if (!isLoading && !roleLoading) {
      checkApprovalStatus();
    }
  }, [user, isSupplier, isLoading, roleLoading]);

  const redirectToLogin = () => {
    navigate('/login');
  };

  return {
    user,
    session,
    isSupplier,
    isApproved,
    isLoading: isLoading || roleLoading || approvalLoading,
    redirectToLogin,
  };
};