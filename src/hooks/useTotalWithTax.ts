import { useMemo } from 'react';
import { usePlatformTax } from './usePlatformTax';
import { applyPlatformTax } from '@/utils/priceWithTax';
import { calculateSafeTotal } from '@/components/event-simulator/utils/priceUtils';

/**
 * Hook para calcular totais com taxa da plataforma aplicada
 * Garante que todos os cálculos de total incluam consistentemente a taxa
 */
export const useTotalWithTax = () => {
  const { platformTax } = usePlatformTax();

  const calculateTotalWithTax = useMemo(() => {
    return (items: any[], alreadyIncludesTax: boolean = false) => {
      const baseTotal = calculateSafeTotal(items);
      
      // Se os itens já incluem taxa, retornar o total diretamente
      if (alreadyIncludesTax) {
        return baseTotal;
      }
      
      // Se não, aplicar taxa da plataforma
      return applyPlatformTax(baseTotal, platformTax);
    };
  }, [platformTax]);

  const calculateItemWithTax = useMemo(() => {
    return (itemPrice: number, alreadyIncludesTax: boolean = false) => {
      if (alreadyIncludesTax) {
        return itemPrice;
      }
      return applyPlatformTax(itemPrice, platformTax);
    };
  }, [platformTax]);

  return {
    platformTax,
    calculateTotalWithTax,
    calculateItemWithTax,
    applyTaxToValue: (value: number) => applyPlatformTax(value, platformTax)
  };
};