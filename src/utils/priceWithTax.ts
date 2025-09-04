/**
 * Utilitários para aplicar taxa da plataforma nos valores de exibição
 */

/**
 * Aplica taxa da plataforma em um valor
 */
export const applyPlatformTax = (value: number, taxRate: number): number => {
  if (!value || taxRate <= 0) return value;
  return value * (1 + taxRate / 100);
};

/**
 * Remove a taxa da plataforma de um valor (para obter valor base)
 */
export const removePlatformTax = (valueWithTax: number, taxRate: number): number => {
  if (!valueWithTax || taxRate <= 0) return valueWithTax;
  return valueWithTax / (1 + taxRate / 100);
};

/**
 * Aplica taxa da plataforma em um array de itens com propriedade totalPrice
 */
export const applyPlatformTaxToItems = <T extends { totalPrice: number }>(
  items: T[], 
  taxRate: number
): T[] => {
  if (taxRate <= 0) return items;
  
  return items.map(item => ({
    ...item,
    originalPrice: item.totalPrice,
    totalPrice: applyPlatformTax(item.totalPrice, taxRate)
  }));
};

/**
 * Aplica taxa da plataforma em estruturas complexas de fornecedores selecionados
 */
export const applyPlatformTaxToSelectedSuppliers = (
  selectedSuppliers: any,
  taxRate: number
): any => {
  if (!selectedSuppliers || taxRate <= 0) return selectedSuppliers;

  const processedSuppliers: any = {};

  Object.entries(selectedSuppliers).forEach(([category, suppliers]: [string, any]) => {
    if (Array.isArray(suppliers)) {
      processedSuppliers[category] = suppliers.map((supplier: any) => {
        if (supplier.items && Array.isArray(supplier.items)) {
          // Estrutura com items
          return {
            ...supplier,
            items: supplier.items.map((item: any) => ({
              ...item,
              originalPrice: item.totalPrice || item.price,
              totalPrice: applyPlatformTax(item.totalPrice || item.price || 0, taxRate),
              price: applyPlatformTax(item.price || 0, taxRate)
            }))
          };
        } else {
          // Estrutura simples
          return {
            ...supplier,
            originalPrice: supplier.totalPrice || supplier.price,
            totalPrice: applyPlatformTax(supplier.totalPrice || supplier.price || 0, taxRate),
            price: applyPlatformTax(supplier.price || 0, taxRate)
          };
        }
      });
    } else if (typeof suppliers === 'object' && suppliers !== null) {
      // Objeto único
      if (suppliers.items && Array.isArray(suppliers.items)) {
        processedSuppliers[category] = {
          ...suppliers,
          items: suppliers.items.map((item: any) => ({
            ...item,
            originalPrice: item.totalPrice || item.price,
            totalPrice: applyPlatformTax(item.totalPrice || item.price || 0, taxRate),
            price: applyPlatformTax(item.price || 0, taxRate)
          }))
        };
      } else {
        processedSuppliers[category] = {
          ...suppliers,
          originalPrice: suppliers.totalPrice || suppliers.price,
          totalPrice: applyPlatformTax(suppliers.totalPrice || suppliers.price || 0, taxRate),
          price: applyPlatformTax(suppliers.price || 0, taxRate)
        };
      }
    } else {
      processedSuppliers[category] = suppliers;
    }
  });

  return processedSuppliers;
};