export interface DecorationProduct {
  id: string;
  product_code: string;
  product: string;
  sub_product?: string;
  color?: string;
  material?: string;
  units?: string;
  units_stock?: number;
  size?: string;
  seller?: string;
  price?: number;
  originalPrice?: number; // Preço original antes da taxa da plataforma
  image_url?: string;
  image_urls?: string[]; // Array de URLs para múltiplas imagens
}

export interface DecorationProductGroup {
  product: string;
  variants: DecorationProduct[];
}

export interface DecorationSelection {
  product: DecorationProduct;
  quantity: number;
  totalPrice: number;
}

export interface DecorationSelectionSummary {
  selections: DecorationSelection[];
  totalPrice: number;
}