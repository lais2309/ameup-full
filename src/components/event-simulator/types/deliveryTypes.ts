
export interface SupplierDelivery {
  id: string;
  order_id: string;
  client_name: string;
  address: string;
  status: 'preparing' | 'preparando' | 'on_route' | 'delivered' | 'pending' | 'confirmed' | 'a_caminho' | 'delayed' | 'cancelled';
  estimated_time: string;
  driver_name?: string;
  driver_phone?: string;
  supplier_id?: string;
  date_delivery?: string; // New field for delivery date
  // Adding missing properties that are being used in DeliveryTab
  eventName?: string;
  totalValue?: number;
  time?: string;
  endTime?: string;
  guests?: number;
  contactEmail?: string;
  // Compatibility fields
  clientName?: string;
  contactName?: string;
  scheduledDate?: string;
  date?: string;
  items?: any[];
  notes?: string;
  orderId?: string;
  contactPhone?: string;
}
