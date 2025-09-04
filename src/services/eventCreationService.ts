
import { supabase } from "@/integrations/supabase/client";
import { SupplierOption } from "@/components/event-simulator/types/supplierTypes";
import { optimizeSelectedSuppliers } from "@/utils/supplierJsonOptimizer";

export interface CreateEventData {
  eventType: string;
  occasion: string;
  eventDate: string;
  guestCount: number;
  location: string;
  totalValue: number;
  selectedSuppliers: { [key: string]: SupplierOption };
  userId?: string;
  additionalDetails?: string;
}

export const createEvent = async (eventData: CreateEventData): Promise<string | null> => {
  try {
    console.log("Creating event with data:", eventData);

    const total = Object.values(eventData.selectedSuppliers).reduce((sum, supplier) => {
      return sum + (supplier.totalPrice || 0);
    }, 0);

    // Convert selectedSuppliers to a format compatible with JSON and optimize
    const rawSuppliers = JSON.parse(JSON.stringify(eventData.selectedSuppliers));
    const suppliersForDb = optimizeSelectedSuppliers(rawSuppliers, eventData.guestCount);
    console.log("🚀 Event creation using optimized suppliers:", suppliersForDb);

    // Generate unique event code
    const randomId = Math.random().toString(36).substr(2, 9).toUpperCase();
    const timestamp = Date.now().toString().slice(-6);
    const eventCode = `EVT-${timestamp}-${randomId}`;

    const { data: event, error: eventError } = await supabase
      .from('events')
      .insert({
        type_of_event: eventData.eventType,
        event_type: eventData.eventType,
        event_date: eventData.eventDate,
        event_code: eventCode,
        guest_count: eventData.guestCount,
        total_value: total,
        payment_method: 'pix',
        status: 'programado',
        user_id: eventData.userId || null,
        additional_details: eventData.additionalDetails || null,
        selected_suppliers: suppliersForDb,
        created_by: eventData.userId || null,
        address_code: '', // Will be added when user provides address
        delivery_supplier: [] // Initialize empty delivery supplier array
      })
      .select('id')
      .single();

    if (eventError) {
      console.error("Error creating event:", eventError);
      throw new Error("Erro ao criar evento");
    }

    if (!event) {
      throw new Error("Evento não foi criado");
    }

    console.log("Event created with ID:", event.id);
    return event.id;
  } catch (error) {
    console.error("Error in createEvent:", error);
    return null;
  }
};
