
import { useState, useEffect } from 'react';
import { useSupplierAuth } from './useSupplierAuth';
import { updateDeliveryDate, getEventDeliveryData } from '@/services/deliveryService';
import { toast } from 'sonner';
import { calculateDeliveryDate, needsEarlyDelivery } from '@/utils/dateUtils';

export const useDeliveryManagement = (eventId?: string) => {
  const { user, isSupplier, isApproved } = useSupplierAuth();
  const [deliveryData, setDeliveryData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchDeliveryData = async () => {
    if (!eventId) return;

    try {
      setIsLoading(true);
      const data = await getEventDeliveryData(eventId);
      
      // Process data to ensure correct delivery dates
      let processedData: any[] = [];
      
      if (Array.isArray(data)) {
        processedData = data.map(item => {
          // Type cast to ensure we can access properties safely
          const deliveryItem = item as any;
          
          // If date_delivery is missing for categories that need early delivery, calculate it
          if (!deliveryItem.date_delivery && needsEarlyDelivery(deliveryItem.category)) {
            return {
              ...deliveryItem,
              date_delivery: calculateDeliveryDate(deliveryItem.event_date || new Date())
            };
          }
          return deliveryItem;
        });
      }
      
      setDeliveryData(processedData);
    } catch (error) {
      console.error('Error fetching delivery data:', error);
      toast.error('Erro ao carregar dados de entrega');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (eventId && isSupplier && isApproved) {
      fetchDeliveryData();
    }
  }, [eventId, isSupplier, isApproved]);

  const updateSupplierDeliveryDate = async (supplierId: string, deliveryDate: string) => {
    if (!eventId) {
      toast.error('Event ID não encontrado');
      return false;
    }

    try {
      setIsLoading(true);
      await updateDeliveryDate(eventId, supplierId, deliveryDate);
      await fetchDeliveryData(); // Refresh data
      toast.success('Data de entrega atualizada com sucesso');
      return true;
    } catch (error) {
      console.error('Error updating delivery date:', error);
      toast.error('Erro ao atualizar data de entrega');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    deliveryData,
    isLoading,
    updateSupplierDeliveryDate,
    refreshDeliveryData: fetchDeliveryData
  };
};
