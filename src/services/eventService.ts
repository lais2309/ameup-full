
import { supabase } from "@/integrations/supabase/client";
import { Database } from "@/integrations/supabase/types";

export type Event = Database["public"]["Tables"]["events"]["Row"] & {
  suppliers?: EventSupplier[];
  delivery_supplier?: any; // JSON data for delivery and scheduling info
};

export type Supplier = {
  id: string;
  name: string;
  service_type: string;
  contact_email: string | null;
  contact_phone: string | null;
};

export type EventSupplier = {
  id: string;
  supplier_id: string;
  supplier_name?: string;
  supplier_service?: string;
  value: number;
  notes: string | null;
};

const filterEventsByStatusAndDate = (events: Event[]): Event[] => {
  const allowedStatuses = ["programado", "em_preparacao", "a_caminho", "prorrogado", "reprogramado", "entregue"];
  const today = new Date();
  
  return events.filter(event => {
    // Verificar se o status está na lista permitida
    if (!allowedStatuses.includes(event.status)) {
      return false;
    }
    
    // Para eventos "entregue", verificar se está dentro dos 15 dias
    if (event.status === "entregue") {
      const eventDate = new Date(event.event_date + 'T00:00:00');
      const daysSinceEvent = (today.getTime() - eventDate.getTime()) / (1000 * 3600 * 24);
      return daysSinceEvent <= 15;
    }
    
    // Para outros status, incluir sempre
    return true;
  });
};

export const getEvents = async (userId?: string): Promise<Event[]> => {
  try {
    // Get current user session for security
    const { data: { session } } = await supabase.auth.getSession();
    const currentUserId = userId || session?.user?.id;

    if (!currentUserId) {
      console.warn("No authenticated user found for getEvents");
      return [];
    }

    const { data: events, error } = await supabase
      .from("events")
      .select("*")
      .eq("user_id", currentUserId) // Explicit filter by user_id
      .order("event_date", { ascending: true });

    if (error) {
      console.error("Error fetching events:", error);
      return [];
    }

    return events || [];
  } catch (error) {
    console.error("Error in getEvents:", error);
    return [];
  }
};

export const getFilteredEvents = async (userId?: string): Promise<Event[]> => {
  try {
    const events = await getEvents(userId);
    return filterEventsByStatusAndDate(events);
  } catch (error) {
    console.error("Error in getFilteredEvents:", error);
    return [];
  }
};

export const getSuppliers = async (): Promise<Supplier[]> => {
  try {
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .order("name");

    if (error) {
      console.error("Error fetching suppliers:", error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error("Error in getSuppliers:", error);
    return [];
  }
};
