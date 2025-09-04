
export interface GuestRange {
  minGuests: number;
  maxGuests: number;
  pricePerPerson: number;
  basePrice?: number;
}

export interface PriceRange {
  minGuests: number;
  maxGuests: number;
  pricePerPerson: number;
  basePrice?: number;
  // Alternative property names for compatibility
  guestCountMin?: number;
  guestCountMax?: number;
  pricePerGuest?: number;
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
  guestRanges?: GuestRange[];
  // Novos campos para precificação especial
  special_pricing?: boolean;
  special_price?: PriceRange[] | any;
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
  guestRanges?: GuestRange[];
  // New fields for enhanced menu management
  images?: string[];
  serviceType?: string;
  eventHours?: number;
  priceTiers?: PriceRange[];
  priceRanges?: PriceRange[];
  status?: 'available' | 'unavailable';
  // Novos campos para precificação especial
  special_pricing?: boolean;
  special_price?: PriceRange[] | any;
}

export interface ProductData {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl?: string;
  available: boolean;
}

export interface StoreHours {
  dayOfWeek: string;
  day: string;
  open: string;
  close: string;
  isOpen: boolean;
}
