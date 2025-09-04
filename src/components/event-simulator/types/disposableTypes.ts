
export interface DisposableProduct {
  id: string;
  product_id: string; // ID do produto principal (mesmo entre variantes)
  product_name: string;
  sub_product?: string;
  color?: string;
  product_code?: string;
  price: number;
  originalPrice?: number; // Preço original antes da taxa da plataforma
  units?: number;
  units_stock?: number;
  material?: string;
  seller?: string;
  supplier_id?: string;
  size?: string;
  image_url?: string;
  image_urls?: string[]; // Array de URLs para múltiplas imagens
  created_at: string;
  updated_at: string;
  suppliers?: {
    id?: string;
    name: string;
  };
}

export interface DisposableProductGroup {
  product_id: string;
  product_name: string;
  variants: DisposableProduct[];
}

export interface DisposableSelection {
  product: DisposableProduct;
  quantity: number;
  totalPrice: number;
}

export interface DisposableSelectionSummary {
  selections: DisposableSelection[];
  totalPrice: number;
}
