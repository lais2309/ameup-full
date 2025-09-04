
import { supabase } from "@/integrations/supabase/client";

export const updateDeliveryDate = async (
  eventId: string,
  supplierId: string,
  deliveryDate: string
): Promise<void> => {
  try {
    console.log('Updating delivery date:', { eventId, supplierId, deliveryDate });
    
    const { error } = await supabase.rpc('update_delivery_supplier_date', {
      event_id: eventId,
      supplier_id: supplierId,
      delivery_date: deliveryDate
    });

    if (error) {
      console.error('Error updating delivery date:', error);
      throw new Error(`Failed to update delivery date: ${error.message}`);
    }

    console.log('Delivery date updated successfully');
  } catch (error) {
    console.error('Error in updateDeliveryDate:', error);
    throw error;
  }
};

export const getEventDeliveryData = async (eventId: string) => {
  try {
    const { data, error } = await supabase
      .from('events')
      .select('delivery_supplier')
      .eq('id', eventId)
      .single();

    if (error) {
      console.error('Error fetching delivery data:', error);
      throw error;
    }

    return data?.delivery_supplier || [];
  } catch (error) {
    console.error('Error in getEventDeliveryData:', error);
    throw error;
  }
};
