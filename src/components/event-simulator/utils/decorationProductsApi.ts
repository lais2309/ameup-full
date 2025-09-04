import { supabase } from "@/integrations/supabase/client";
import { DecorationProduct, DecorationProductGroup } from "../types/decorationTypes";

export interface DecorationProductWithQuantity {
  variantId: string;
  product: DecorationProduct;
  quantity: number;
  totalPrice: number;
}

export const fetchDecorationProducts = async (): Promise<DecorationProduct[]> => {
  try {
    console.log("Fetching decoration products from database");
    
    const { data, error } = await supabase
      .from('decoration_products')
      .select('*, suppliers(name)')
      .order('product', { ascending: true });

    if (error) {
      console.error("Error fetching decoration products:", error);
      throw error;
    }

    console.log("Decoration products fetched successfully:", data?.length || 0, "products");
    return data || [];
  } catch (error) {
    console.error("Error in fetchDecorationProducts:", error);
    throw error;
  }
};

export const groupProductsByProduct = (products: DecorationProduct[]): DecorationProductGroup[] => {
  const grouped: { [key: string]: DecorationProduct[] } = {};
  
  products.forEach(product => {
    const productName = product.product || 'Sem categoria';
    if (!grouped[productName]) {
      grouped[productName] = [];
    }
    grouped[productName].push(product);
  });
  
  return Object.entries(grouped).map(([product, variants]) => ({
    product,
    variants: variants.sort((a, b) => {
      // Ordenar por sub_product, depois por size
      if (a.sub_product && b.sub_product) {
        return a.sub_product.localeCompare(b.sub_product);
      }
      if (!a.sub_product && b.sub_product) return 1;
      if (a.sub_product && !b.sub_product) return -1;
      
      if (a.size && b.size) {
        return a.size.localeCompare(b.size);
      }
      return 0;
    })
  }));
};