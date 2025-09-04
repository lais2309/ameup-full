import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface TaxCheckoutData {
  id: number;
  payment_form: string;
  visa: number;
  master: number;
  elo: number;
  hiper: number;
  others: number;
  tax_platform?: number;
}

export interface InstallmentOption {
  id: number;
  label: string;
  taxRate: number;
}

export const useTaxCheckout = () => {
  const [taxData, setTaxData] = useState<TaxCheckoutData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTaxData = async () => {
      try {
        setIsLoading(true);
        // Direct query to tax_checkout table
        const { data, error } = await supabase
          .from("tax_checkout" as any)
          .select("*")
          .gte("id", 1)
          .lte("id", 12)
          .order("id");

        if (error) throw error;
        
        // Convert string numbers to actual numbers
        const processedData = (data || []).map((item: any) => ({
          ...item,
          id: Number(item.id),
          visa: Number(item.visa) || 0,
          master: Number(item.master) || 0,
          elo: Number(item.elo) || 0,
          hiper: Number(item.hiper) || 0,
          others: Number(item.others) || 0,
          tax_platform: item.tax_platform ? Number(item.tax_platform) : undefined,
        })) as TaxCheckoutData[];
        
        setTaxData(processedData);
      } catch (err) {
        console.error("Error fetching tax data:", err);
        setError("Erro ao carregar dados de taxa");
      } finally {
        setIsLoading(false);
      }
    };

    fetchTaxData();
  }, []);

  const mapBrandToColumn = (cardBrand: string): keyof TaxCheckoutData => {
    switch (cardBrand.toLowerCase()) {
      case "visa":
        return "visa";
      case "mastercard":
        return "master";
      case "elo":
        return "elo";
      case "hipercard":
        return "hiper";
      default:
        return "others";
    }
  };

  const getInstallmentOptions = (cardBrand: string): InstallmentOption[] => {
    if (!cardBrand || taxData.length === 0) return [];
    
    const columnKey = mapBrandToColumn(cardBrand);
    
    return taxData.map((tax) => ({
      id: tax.id,
      label: `${tax.payment_form} taxa ${Number(tax[columnKey]) || 0}%`,
      taxRate: Number(tax[columnKey]) || 0
    }));
  };

  const getTaxByInstallment = (installmentId: number, cardBrand: string): number => {
    if (!cardBrand || taxData.length === 0) return 0;
    
    const tax = taxData.find(t => t.id === installmentId);
    if (!tax) return 0;
    
    const columnKey = mapBrandToColumn(cardBrand);
    return Number(tax[columnKey]) || 0;
  };

  return {
    taxData,
    isLoading,
    error,
    getInstallmentOptions,
    getTaxByInstallment,
    mapBrandToColumn
  };
};