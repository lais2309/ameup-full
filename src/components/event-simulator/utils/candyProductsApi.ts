
import { supabase } from "@/integrations/supabase/client";

export interface CandyProduct {
  id: number;
  product: string | null;
  sub_product: string | null;
  price: number;
  size: string | null;
  seller: string | null;
  supplier_id: string | null;
  minimum_quantity: number | null;
  image_url: string | null;
  created_at: string;
}

export const fetchCandyProducts = async (): Promise<CandyProduct[]> => {
  try {
    const { data, error } = await supabase
      .from("candy_products")
      .select("*")
      .order("product", { ascending: true });

    if (error) {
      console.error("Error fetching candy products:", error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error("Error in fetchCandyProducts:", error);
    return [];
  }
};
