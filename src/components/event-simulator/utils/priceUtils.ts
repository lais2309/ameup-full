/**
 * Utility functions for safe price conversion and formatting
 */

/**
 * Safely converts any price value to a number
 */
export const safeParsePrice = (price: any): number => {
  if (typeof price === 'number') {
    return price;
  }
  
  if (typeof price === 'string') {
    // Remove any currency symbols, spaces, and convert comma to dot
    const cleanPrice = price.replace(/[^\d,.-]/g, '').replace(',', '.');
    const parsed = parseFloat(cleanPrice);
    return isNaN(parsed) ? 0 : parsed;
  }
  
  return 0;
};

/**
 * Formats a number as Brazilian currency
 */
export const formatBRL = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

/**
 * Safely calculates total from an array of items with price properties
 */
export const calculateSafeTotal = (items: any[]): number => {
  return items.reduce((total, item) => {
    if (item.totalPrice !== undefined) {
      return total + safeParsePrice(item.totalPrice);
    }
    
    if (item.price !== undefined && item.quantity !== undefined) {
      return total + (safeParsePrice(item.price) * item.quantity);
    }
    
    if (item.price !== undefined) {
      return total + safeParsePrice(item.price);
    }
    
    return total;
  }, 0);
};