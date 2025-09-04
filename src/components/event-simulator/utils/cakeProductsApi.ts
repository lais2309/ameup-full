
import { supabase } from "@/integrations/supabase/client";

export interface CakeSize {
  id: string;
  name: string;
  subtitle: string | null;
  serves: string | null;
  base_price: number;
  weight_kg: number | null;
  order_index: number;
  seller: string | null;
  supplier_id: string | null;
}

export interface CakeFlavor {
  id: string;
  name: string;
  is_premium: boolean;
  additional_price: number;
  available: boolean;
  order_index: number;
  seller: string | null;
  supplier_id: string | null;
}

export interface CakeFilling {
  id: string;
  name: string;
  filling_type: 'primary' | 'secondary';
  additional_price: number;
  available: boolean;
  order_index: number;
  seller: string | null;
  supplier_id: string | null;
}

export interface CakeDecoration {
  id: string;
  name: string;
  is_special: boolean;
  additional_price: number;
  available: boolean;
  order_index: number;
  number_colors: number;
  seller: string | null;
  supplier_id: string | null;
  image_url: string | null;
}

export const fetchCakeSizes = async (): Promise<CakeSize[]> => {
  try {
    const { data, error } = await supabase
      .from("cake_sizes")
      .select("*")
      .order("order_index", { ascending: true });

    if (error) {
      console.error("Error fetching cake sizes:", error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error("Error in fetchCakeSizes:", error);
    return [];
  }
};

export const fetchCakeFlavors = async (): Promise<CakeFlavor[]> => {
  try {
    const { data, error } = await supabase
      .from("cake_flavors")
      .select("*")
      .eq("available", true)
      .order("order_index", { ascending: true });

    if (error) {
      console.error("Error fetching cake flavors:", error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error("Error in fetchCakeFlavors:", error);
    return [];
  }
};

export const fetchCakeFillings = async (type: 'primary' | 'secondary'): Promise<CakeFilling[]> => {
  try {
    const { data, error } = await supabase
      .from("cake_fillings")
      .select("*")
      .eq("filling_type", type)
      .eq("available", true)
      .order("order_index", { ascending: true });

    if (error) {
      console.error("Error fetching cake fillings:", error);
      return [];
    }

    return (data || []).map(item => ({
      ...item,
      filling_type: item.filling_type as 'primary' | 'secondary'
    }));
  } catch (error) {
    console.error("Error in fetchCakeFillings:", error);
    return [];
  }
};

export const fetchCakeDecorations = async (): Promise<CakeDecoration[]> => {
  try {
    const { data, error } = await supabase
      .from("cake_decorations")
      .select("*")
      .eq("available", true)
      .order("order_index", { ascending: true });

    if (error) {
      console.error("Error fetching cake decorations:", error);
      return [];
    }

    return (data || []).map(item => ({
      ...item,
      number_colors: (item as any).number_colors || 0,
      image_url: item.Image_url || null
    }));
  } catch (error) {
    console.error("Error in fetchCakeDecorations:", error);
    return [];
  }
};

export const calculateCakePrice = (
  size: CakeSize,
  flavor: CakeFlavor,
  filling1: CakeFilling,
  filling2: CakeFilling | null,
  decoration: CakeDecoration,
  platformTax?: number
): number => {
  let totalPrice = size.base_price;
  
  if (flavor.is_premium) {
    totalPrice += flavor.additional_price;
  }
  
  totalPrice += filling1.additional_price;
  
  if (filling2) {
    totalPrice += filling2.additional_price;
  }
  
  if (decoration.is_special) {
    totalPrice += decoration.additional_price;
  }
  
  // Apply platform tax if provided
  if (platformTax) {
    totalPrice = totalPrice * (1 + platformTax / 100);
  }
  
  return totalPrice;
};
