
export interface SupplierOrder {
  id: string;
  event_name: string;
  client_name: string;
  date: string;
  time: string;
  end_time?: string;
  guests: number;
  total_value: number;
  value: number;
  status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'delayed' | 'extended';
  payment_method: string;
  location: string;
  address: string;
  items: any[];
  menu_items?: string[];
  notes?: string;
  contact_phone?: string;
  contact_email?: string;
  additional_time?: number; // For extended orders
  // Compatibility fields
  eventName?: string;
  clientName?: string;
  eventType?: string;
}
