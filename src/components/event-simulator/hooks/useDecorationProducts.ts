import { useState, useEffect, useCallback, useMemo } from 'react';
import { DecorationProduct, DecorationProductGroup, DecorationSelection } from '../types/decorationTypes';
import { fetchDecorationProducts, groupProductsByProduct, DecorationProductWithQuantity } from '../utils/decorationProductsApi';

export const useDecorationProducts = (platformTax: number = 0) => {
  const [products, setProducts] = useState<DecorationProduct[]>([]);
  const [groupedProducts, setGroupedProducts] = useState<DecorationProductGroup[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<Map<string, DecorationSelection>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const fetchedProducts = await fetchDecorationProducts();
      setProducts(fetchedProducts);
      
      const grouped = groupProductsByProduct(fetchedProducts);
      setGroupedProducts(grouped);
    } catch (err) {
      console.error('Error loading decoration products:', err);
      setError('Erro ao carregar produtos de decoração');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const addProduct = useCallback((product: DecorationProduct, quantity: number = 1) => {
    const basePrice = product.price || 0;
    const priceWithTax = basePrice * (1 + platformTax / 100);
    const totalPrice = priceWithTax * quantity;
    
    // Store original price for reference
    const productWithOriginalPrice = {
      ...product,
      originalPrice: basePrice,
      price: priceWithTax
    };
    
    setSelectedProducts(prev => {
      const newMap = new Map(prev);
      const existingSelection = newMap.get(product.id);
      
      if (existingSelection) {
        const newQuantity = existingSelection.quantity + quantity;
        newMap.set(product.id, {
          product: productWithOriginalPrice,
          quantity: newQuantity,
          totalPrice: priceWithTax * newQuantity
        });
      } else {
        newMap.set(product.id, {
          product: productWithOriginalPrice,
          quantity,
          totalPrice
        });
      }
      
      return newMap;
    });
  }, [platformTax]);

  const updateQuantity = useCallback((productId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      setSelectedProducts(prev => {
        const newMap = new Map(prev);
        newMap.delete(productId);
        return newMap;
      });
      return;
    }

    setSelectedProducts(prev => {
      const newMap = new Map(prev);
      const selection = newMap.get(productId);
      
      if (selection) {
        const priceWithTax = selection.product.price || 0; // Already includes tax from addProduct
        newMap.set(productId, {
          ...selection,
          quantity: newQuantity,
          totalPrice: priceWithTax * newQuantity
        });
      }
      
      return newMap;
    });
  }, []);

  const removeProduct = useCallback((productId: string) => {
    setSelectedProducts(prev => {
      const newMap = new Map(prev);
      newMap.delete(productId);
      return newMap;
    });
  }, []);

  // Sync function for external removal by unique ID (used for cart removal)
  const removeByUniqueId = useCallback((uniqueId: string) => {
    setSelectedProducts(prev => {
      const newMap = new Map(prev);
      
      // Find product by matching unique ID logic
      for (const [key, selection] of newMap.entries()) {
        const productUniqueId = selection.product.id || 
          selection.product.product_code || 
          `${selection.product.product}-${selection.product.color}-${selection.product.size}`;
        
        if (productUniqueId === uniqueId) {
          newMap.delete(key);
          break;
        }
      }
      
      return newMap;
    });
  }, []);

  const getTotalPrice = useCallback((): number => {
    return Array.from(selectedProducts.values()).reduce((total, selection) => {
      return total + selection.totalPrice;
    }, 0);
  }, [selectedProducts]);

  const getSelectedProductsWithQuantity = useCallback((): DecorationProductWithQuantity[] => {
    return Array.from(selectedProducts.values()).map(selection => ({
      variantId: selection.product.id,
      product: selection.product,
      quantity: selection.quantity,
      totalPrice: selection.totalPrice
    }));
  }, [selectedProducts]);

  const clearSelections = () => {
    setSelectedProducts(new Map());
  };

  return {
    products,
    groupedProducts,
    selectedProducts: Array.from(selectedProducts.values()),
    loading,
    error,
    addProduct,
    updateQuantity,
    removeProduct,
    removeByUniqueId,
    getTotalPrice,
    getSelectedProductsWithQuantity,
    clearSelections,
    reload: loadProducts
  };
};