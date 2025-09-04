
import { supabase } from "@/integrations/supabase/client";
import { DisposableProduct, DisposableProductGroup } from "../types/disposableTypes";

export interface DisposableProductWithQuantity {
  variantId: string; // ID específico da variante selecionada
  product: DisposableProduct;
  quantity: number;
  totalPrice: number;
}

export const fetchDisposableProducts = async (): Promise<DisposableProduct[]> => {
  try {
    console.log("Fetching disposable products from database");
    
    const { data, error } = await supabase
      .from('disposable_products')
      .select('*, suppliers(id, name)')
      .order('product_name', { ascending: true });

    if (error) {
      console.error("Error fetching disposable products:", error);
      throw error;
    }

    console.log("Disposable products fetched successfully:", data?.length || 0, "products");
    console.log("Sample product data:", data?.[0]);
    return data || [];
  } catch (error) {
    console.error("Error in fetchDisposableProducts:", error);
    throw error; // Re-throw to let the component handle it
  }
};

export const groupProductsByProductId = (products: DisposableProduct[]): DisposableProductGroup[] => {
  const grouped: { [key: string]: DisposableProduct[] } = {};
  
  products.forEach(product => {
    const productId = product.product_id;
    if (!grouped[productId]) {
      grouped[productId] = [];
    }
    grouped[productId].push(product);
  });
  
  return Object.entries(grouped).map(([product_id, variants]) => ({
    product_id,
    product_name: variants[0].product_name,
    variants: variants.sort((a, b) => {
      // Ordenar por size, colocando itens sem size primeiro
      if (!a.size && b.size) return -1;
      if (a.size && !b.size) return 1;
      if (!a.size && !b.size) return 0;
      return a.size.localeCompare(b.size);
    })
  }));
};
