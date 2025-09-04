
import { getCategoryName, getCategoryIcon } from "@/components/event-simulator/utils/formatters";

export interface CategorySummary {
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  totalValue: number;
  originalValue?: number; // Valor original sem taxa, para referência
}

// Interfaces para tipagem correta dos dados de fornecedores
interface SupplierItem {
  id?: string;
  name?: string;
  totalPrice?: number;
  price?: number;
  quantity?: number;
  [key: string]: any;
}

interface SupplierData {
  id?: string;
  name?: string;
  items?: SupplierItem[];
  totalPrice?: number;
  price?: number;
  quantity?: number;
  [key: string]: any;
}

/**
 * Processa fornecedores selecionados e calcula totais por categoria
 * IMPORTANTE: Os valores retornados já incluem a taxa da plataforma aplicada nas telas de busca
 */
export const processSelectedSuppliers = (selectedSuppliers: any, platformTax?: number): CategorySummary[] => {
  if (!selectedSuppliers || typeof selectedSuppliers !== 'object') {
    return [];
  }

  const categories: CategorySummary[] = [];

  Object.entries(selectedSuppliers).forEach(([categoryId, suppliers]) => {
    if (!suppliers) return;

    const categoryName = getCategoryName(categoryId);
    const categoryIcon = getCategoryIcon(categoryId);
    let categoryTotal = 0;
    let originalTotal = 0;

    // Se é um array de fornecedores
    if (Array.isArray(suppliers)) {
      suppliers.forEach((supplier: SupplierData) => {
        if (!supplier) return;
        
        // Se o fornecedor tem items (estrutura mais complexa)
        if (supplier.items && Array.isArray(supplier.items)) {
          supplier.items.forEach((item: SupplierItem) => {
            const totalPrice = item.totalPrice || item.price || 0;
            categoryTotal += totalPrice;
            
            // Calcular valor original se taxa foi fornecida
            if (platformTax && platformTax > 0) {
              originalTotal += totalPrice / (1 + platformTax / 100);
            } else {
              originalTotal += totalPrice;
            }
          });
        } else {
          // Estrutura simples
          const totalPrice = supplier.totalPrice || supplier.price || 0;
          categoryTotal += totalPrice;
          
          if (platformTax && platformTax > 0) {
            originalTotal += totalPrice / (1 + platformTax / 100);
          } else {
            originalTotal += totalPrice;
          }
        }
      });
    } 
    // Se é um objeto único de fornecedor
    else if (typeof suppliers === 'object') {
      const supplier = suppliers as SupplierData;
      
      if (supplier.items && Array.isArray(supplier.items)) {
        supplier.items.forEach((item: SupplierItem) => {
          const totalPrice = item.totalPrice || item.price || 0;
          categoryTotal += totalPrice;
          
          if (platformTax && platformTax > 0) {
            originalTotal += totalPrice / (1 + platformTax / 100);
          } else {
            originalTotal += totalPrice;
          }
        });
      } else {
        const totalPrice = supplier.totalPrice || supplier.price || 0;
        categoryTotal += totalPrice;
        
        if (platformTax && platformTax > 0) {
          originalTotal += totalPrice / (1 + platformTax / 100);
        } else {
          originalTotal += totalPrice;
        }
      }
    }

    if (categoryTotal > 0) {
      categories.push({
        categoryId,
        categoryName,
        categoryIcon,
        totalValue: categoryTotal,
        originalValue: originalTotal
      });
    }
  });

  return categories;
};

export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};
