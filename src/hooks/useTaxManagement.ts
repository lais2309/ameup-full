import { useState, useEffect } from 'react';
import { useTaxCheckout, TaxCheckoutData } from './useTaxCheckout';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface EditingTaxData extends TaxCheckoutData {
  isEditing?: boolean;
}

interface TempValues {
  [key: string]: number;
}

export const useTaxManagement = () => {
  const { taxData, isLoading, error, getInstallmentOptions, getTaxByInstallment, mapBrandToColumn } = useTaxCheckout();
  const { toast } = useToast();
  
  const [editingRows, setEditingRows] = useState<Set<number>>(new Set());
  const [tempValues, setTempValues] = useState<{ [id: number]: TempValues }>({});
  const [isUpdating, setIsUpdating] = useState<Set<number>>(new Set());
  
  // Platform tax management (ID=13)
  const [platformTaxValue, setPlatformTaxValue] = useState<number>(0);
  const [isEditingPlatformTax, setIsEditingPlatformTax] = useState(false);
  const [isUpdatingPlatformTax, setIsUpdatingPlatformTax] = useState(false);
  const [platformTaxTempValue, setPlatformTaxTempValue] = useState<number>(0);

  const startEditing = (id: number, taxRecord: TaxCheckoutData) => {
    setEditingRows(new Set([...editingRows, id]));
    setTempValues({
      ...tempValues,
      [id]: {
        visa: taxRecord.visa,
        master: taxRecord.master,
        elo: taxRecord.elo,
        hiper: taxRecord.hiper,
        others: taxRecord.others,
        tax_platform: taxRecord.tax_platform || 0,
      }
    });
  };

  const cancelEditing = (id: number) => {
    const newEditingRows = new Set(editingRows);
    newEditingRows.delete(id);
    setEditingRows(newEditingRows);
    
    const newTempValues = { ...tempValues };
    delete newTempValues[id];
    setTempValues(newTempValues);
  };

  const updateTempValue = (id: number, field: string, value: number) => {
    setTempValues({
      ...tempValues,
      [id]: {
        ...tempValues[id],
        [field]: value
      }
    });
  };

  const validateTaxValue = (value: number): boolean => {
    return value >= 0 && value <= 100;
  };

  const saveTaxRecord = async (id: number) => {
    const values = tempValues[id];
    if (!values) return;

    // Validate all values
    for (const [field, value] of Object.entries(values)) {
      if (!validateTaxValue(value)) {
        toast({
          title: "Erro de Validação",
          description: `${field.toUpperCase()}: valor deve estar entre 0% e 100%`,
          variant: "destructive"
        });
        return;
      }
    }

    setIsUpdating(new Set([...isUpdating, id]));

    try {
      const { error } = await supabase
        .from('tax_checkout')
        .update({
          visa: values.visa,
          master: values.master,
          elo: values.elo,
          hiper: values.hiper,
          others: values.others,
          tax_platform: values.tax_platform
        })
        .eq('id', id);

      if (error) throw error;

      // Remove from editing state
      const newEditingRows = new Set(editingRows);
      newEditingRows.delete(id);
      setEditingRows(newEditingRows);
      
      const newTempValues = { ...tempValues };
      delete newTempValues[id];
      setTempValues(newTempValues);

      toast({
        title: "Sucesso",
        description: "Taxa atualizada com sucesso",
        variant: "default"
      });

      // Trigger refetch by reloading the page or calling a refresh function
      window.location.reload();

    } catch (err) {
      console.error('Error updating tax:', err);
      toast({
        title: "Erro",
        description: "Erro ao atualizar taxa. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      const newIsUpdating = new Set(isUpdating);
      newIsUpdating.delete(id);
      setIsUpdating(newIsUpdating);
    }
  };

  const getTaxDataWithEditing = (): EditingTaxData[] => {
    return taxData.map(tax => ({
      ...tax,
      isEditing: editingRows.has(tax.id)
    }));
  };

  const getCurrentValue = (id: number, field: string, originalValue: number): number => {
    return tempValues[id]?.[field] ?? originalValue;
  };

  // Fetch platform tax on mount
  useEffect(() => {
    const fetchPlatformTax = async () => {
      try {
        const { data, error } = await supabase
          .from('tax_checkout')
          .select('tax_platform')
          .eq('id', 13)
          .single();

        if (error) throw error;
        
        const taxValue = Number(data?.tax_platform) || 0;
        setPlatformTaxValue(taxValue);
        setPlatformTaxTempValue(taxValue);
      } catch (err) {
        console.error('Error fetching platform tax:', err);
        toast({
          title: "Erro",
          description: "Erro ao carregar taxa da plataforma",
          variant: "destructive"
        });
      }
    };

    fetchPlatformTax();
  }, [toast]);

  const startEditingPlatformTax = () => {
    setIsEditingPlatformTax(true);
    setPlatformTaxTempValue(platformTaxValue);
  };

  const cancelEditingPlatformTax = () => {
    setIsEditingPlatformTax(false);
    setPlatformTaxTempValue(platformTaxValue);
  };

  const updatePlatformTax = async () => {
    if (!validateTaxValue(platformTaxTempValue)) {
      toast({
        title: "Erro de Validação",
        description: "Taxa da plataforma deve estar entre 0% e 100%",
        variant: "destructive"
      });
      return;
    }

    setIsUpdatingPlatformTax(true);

    try {
      const { error } = await supabase
        .from('tax_checkout')
        .update({ tax_platform: platformTaxTempValue })
        .eq('id', 13);

      if (error) throw error;

      setPlatformTaxValue(platformTaxTempValue);
      setIsEditingPlatformTax(false);

      toast({
        title: "Sucesso",
        description: "Taxa da plataforma atualizada com sucesso",
        variant: "default"
      });

    } catch (err) {
      console.error('Error updating platform tax:', err);
      toast({
        title: "Erro",
        description: "Erro ao atualizar taxa da plataforma. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      setIsUpdatingPlatformTax(false);
    }
  };

  return {
    taxData: getTaxDataWithEditing(),
    isLoading,
    error,
    editingRows,
    tempValues,
    isUpdating,
    startEditing,
    cancelEditing,
    updateTempValue,
    saveTaxRecord,
    getCurrentValue,
    validateTaxValue,
    // Platform tax management
    platformTaxValue,
    isEditingPlatformTax,
    isUpdatingPlatformTax,
    platformTaxTempValue,
    setPlatformTaxTempValue,
    startEditingPlatformTax,
    cancelEditingPlatformTax,
    updatePlatformTax,
    // Re-export original functions
    getInstallmentOptions,
    getTaxByInstallment,
    mapBrandToColumn
  };
};