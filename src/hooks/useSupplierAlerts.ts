import { useState, useEffect } from 'react';
import { useSupplierAuth } from './useSupplierAuth';
import { supabase } from '@/integrations/supabase/client';

export interface SupplierAlert {
  event_id: string;
  event_code: string;
  client_name: string;
  order_number: string;
  change_type: 'hours' | 'guests';
  before_value: string;
  after_value: string;
  created_at: string;
  message: string;
}

export const useSupplierAlerts = () => {
  const { user } = useSupplierAuth();
  const [alerts, setAlerts] = useState<SupplierAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const formatMessage = (changeType: 'hours' | 'guests', beforeValue: string, afterValue: string): string => {
    if (changeType === 'hours') {
      return `Solicitou alteração do tempo de festa para ${afterValue} horas`;
    } else if (changeType === 'guests') {
      return `Aumentou número de convidados de ${beforeValue} para ${afterValue}`;
    }
    return `Alteração do tipo ${changeType}: de ${beforeValue} para ${afterValue}`;
  };

  useEffect(() => {
    const fetchAlerts = async () => {
      if (!user?.id) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const { data, error: rpcError } = await supabase.rpc('get_supplier_change_alerts', {
          supplier_user_id: user.id
        });

        if (rpcError) {
          console.error('Erro ao buscar alertas:', rpcError);
          setError(rpcError.message);
          setAlerts([]);
          return;
        }

        const formattedAlerts: SupplierAlert[] = (data || []).map((alert: any) => ({
          ...alert,
          message: formatMessage(alert.change_type, alert.before_value, alert.after_value)
        }));

        setAlerts(formattedAlerts);
      } catch (err) {
        console.error('Erro inesperado ao buscar alertas:', err);
        setError('Erro ao carregar alertas');
        setAlerts([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAlerts();
  }, [user?.id]);

  return {
    alerts,
    isLoading,
    error,
    refetch: () => {
      if (user?.id) {
        setIsLoading(true);
        // Re-trigger the effect by updating a dependency
      }
    }
  };
};