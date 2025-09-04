// Optimized types for selected_suppliers JSON structure - All Categories

export interface OptimizedSupplier {
  id: string;
  name: string;
  logo_url?: string;
  contact_email?: string;
  contact_phone?: string;
  items: OptimizedItem[];
}

export interface OptimizedItem {
  id: string;
  name: string;
  totalPrice: number;
  category?: string;
  pricePerPerson?: number;
  image_url?: string;
  description?: string;
  quantity?: number;
  basePrice?: number;
  
  // Campos específicos para salgados/buffet
  additional_items?: string;
  necessary_items?: string;
  variants?: any[];
  selectedVariant?: any;
  specialPricing?: boolean;
  specialPrice?: any;
  priceAdditionalHour?: string;
  
  // Campos específicos para decoração/descartáveis/doces
  color?: string;
  material?: string;
  size?: string;
  units?: number;
  product_code?: string;
  sub_product?: string;
  
  // Campos de compatibilidade
  seller?: string;
  product?: string;
  product_name?: string;
}

export interface OptimizedSelectedSuppliers {
  [supplierId: string]: OptimizedSupplier;
}

// Legacy interfaces for backward compatibility
export interface OptimizedSalgadosSupplier {
  supplier_id: string; // Renomeado de 'id' para 'supplier_id'
  name: string;
  logo_url?: string;
  contact_email?: string;
  contact_phone?: string;
  items: OptimizedSalgadosItem[];
  quantity: number; // Novo campo para quantidade total
}

export interface OptimizedSalgadosItem {
  id: string;
  name: string;
  totalPrice: number;
  pricePerPerson?: number;
  image_url?: string;
  description?: string;
  additional_items?: string;
  necessary_items?: string;
  quantity?: number;
  basePrice?: number;
  variants?: any[];
  selectedVariant?: any;
  specialPricing?: boolean;
  specialPrice?: any;
  priceAdditionalHour?: string;
}

export interface LegacyOptimizedSelectedSuppliers {
  salgados?: OptimizedSalgadosSupplier[];
  [category: string]: any;
}

// Legacy structure for compatibility
export interface LegacySalgadosItem {
  id: string;
  name: string;
  category: string;
  totalPrice: number;
  basePrice?: number;
  description?: string;
  image?: string;
  imageUrl?: string;
  variants?: any[];
  selectedVariant?: any;
  quantity?: number;
  additionalItems?: string[];
  necessaryItems?: string[];
  priceAdditionalHour?: string;
  specialPricing?: boolean;
  specialPrice?: any;
  supplier?: {
    id: string;
    name: string;
    logo_url?: string;
    contact_email?: string;
    contact_phone?: string;
  };
  supplier_id?: string;
  pricePerPerson?: number;
  image_url?: string;
  additional_items?: string;
  necessary_items?: string;
}

export interface LegacySelectedSuppliers {
  salgados?: LegacySalgadosItem[];
  [category: string]: any;
}