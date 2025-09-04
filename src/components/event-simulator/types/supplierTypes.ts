
export type SupplierCategory =
  | "buffet"
  | "doces"
  | "decoracao"
  | "descartaveis";

export interface Location {
  city: string;
  state: string;
}

export interface EventData {
  guests: string;
  budget: string;
  eventType: string;
  selectedCategories: string[];
  date: string;
  location: Location;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl?: string;
  available: boolean;
  additional_item: string;
  price_additional_hour: string | null;
  necessary_items: string | null;
  special_pricing: boolean;
  special_price: any;
  supplier_email: string;
  tempo_evento?: number;
}

export interface SupplierOption {
  id: string;
  name: string;
  description: string;
  category: SupplierCategory;
  products: Product[];
  basePrice: number;
  pricePerPerson: number;
  totalPrice: number;
  price: number;
  imageUrl?: string;
  image?: string;
  rating?: number;
  logoUrl?: string;
  isPopular?: boolean;
  variants?: any[];
  selectedVariant?: any;
  quantity?: number;
  additionalItems?: any[];
  necessaryItems?: any[];
  priceAdditionalHour?: number | null;
  specialPricing?: boolean;
  specialPrice?: any;
  supplier?: {
    id: string;
    name: string;
    logo_url?: string;
    contact_email?: string;
    contact_phone?: string;
    description?: string;
  };
}

// Legacy types for backward compatibility
export interface PriceRange {
  minGuests: number;
  maxGuests: number;
  pricePerPerson: number;
  basePrice?: number;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl?: string;
  available: boolean;
  supplier_email: string;
  additional_item?: string;
  price_additional_hour?: string;
  necessary_items?: string;
  guestRanges?: any[];
  images?: string[];
  serviceType?: string;
  eventHours?: number;
  priceTiers?: PriceRange[];
  priceRanges?: PriceRange[];
  status?: 'available' | 'unavailable';
  special_pricing?: boolean;
  special_price?: PriceRange[] | any;
}

export interface SupplierData {
  supplierName: string;
  description: string;
  products: any[];
  category: string;
  orders: SupplierOrder[];
  deliveries: SupplierDelivery[];
  reviews: SupplierReview[];
  financialData: FinancialData;
  menuItems: MenuItem[];
  storeHours: any[];
  orderLimit: number;
  storeStatus: string;
  profileImage: string;
  availableDates: any[];
  partyDuration: number;
}

export interface SupplierOrder {
  id: string;
  event_name?: string;
  client_name?: string;
  date: string;
  time?: string;
  end_time?: string;
  guests?: number;
  total_value?: number;
  value?: number;
  status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'delayed' | 'extended';
  payment_method?: string;
  location?: string;
  address?: string;
  items?: any[];
  menu_items?: any[];
  notes?: string;
  contact_phone?: string;
  contact_email?: string;
  additional_time?: number;
  // Legacy compatibility fields
  customerName?: string;
  eventDate?: string;
  eventName?: string;
}

export interface SupplierDelivery {
  id: string;
  order_id?: string;
  client_name?: string;
  address: string;
  status: 'pending' | 'in_transit' | 'delivered' | 'cancelled';
  estimated_time?: string;
  driver_name?: string;
  driver_phone?: string;
  // Legacy compatibility fields
  orderId?: string;
  deliveryDate?: string;
  clientName?: string;
}

export interface SupplierReview {
  id: string;
  client_name?: string;
  rating: number;
  comment: string;
  date: string;
  event_type?: string;
  // Legacy compatibility fields
  customerName?: string;
  eventName?: string;
  orderId?: string;
  replied?: boolean;
}

export interface FinancialData {
  id: string;
  month: string;
  soldItems: number;
  revenue: number;
  totalRevenue: number;
  monthlyRevenue: number;
  averageOrderValue: number;
  profit: number;
  expenses: number;
  growth: number;
  pendingPayments: number;
  receivedPayments: number;
  processingPayments: number;
  totalOrdersValue: number;
  pendingOrdersValue: number;
  commission: number;
  receivable: number;
  transfers: any[];
}

export interface SupplierProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl?: string;
  available: boolean;
  supplier_email: string;
  additional_item?: string;
  price_additional_hour?: string;
  necessary_items?: string;
  guestRanges?: any[];
  special_pricing?: boolean;
  special_price?: PriceRange[] | any;
}

// Type aliases for compatibility
export type ProductData = Product;
