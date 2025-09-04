
import { useState, useEffect, useCallback, useMemo } from "react";
import { fetchDisposableProducts, groupProductsByProductId, DisposableProductWithQuantity } from "../utils/disposableProductsApi";
import { DisposableProduct, DisposableProductGroup, DisposableSelection } from "../types/disposableTypes";

export const useDisposableProducts = (platformTax: number = 0) => {
  const [products, setProducts] = useState<DisposableProduct[]>([]);
  const [groupedProducts, setGroupedProducts] = useState<DisposableProductGroup[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<Map<string, DisposableSelection>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Debug logging for state changes
  const debugLog = useCallback((action: string, details?: any) => {
    console.log(`🔧 useDisposableProducts: ${action}`, details);
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      const fetchedProducts = await fetchDisposableProducts();
      setProducts(fetchedProducts);
      
      const grouped = groupProductsByProductId(fetchedProducts);
      setGroupedProducts(grouped);
    } catch (err) {
      console.error("Error loading disposable products:", err);
      setError("Erro ao carregar produtos descartáveis");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const addProduct = useCallback((product: DisposableProduct, quantity: number = 1) => {
    debugLog('addProduct', { productId: product.id, quantity });
    const basePrice = product.price || 0;
    // Aplicar taxa da plataforma no preço se fornecida
    const price = platformTax > 0 ? basePrice * (1 + platformTax / 100) : basePrice;
    const totalPrice = price * quantity;
    
    setSelectedProducts(prev => {
      const newMap = new Map(prev);
      const existingSelection = newMap.get(product.id);
      
      if (existingSelection) {
        const newQuantity = existingSelection.quantity + quantity;
        newMap.set(product.id, {
          product: {
            ...product,
            price: price, // Usar preço com taxa aplicada
            originalPrice: basePrice // Preservar preço original
          },
          quantity: newQuantity,
          totalPrice: price * newQuantity
        });
      } else {
        newMap.set(product.id, {
          product: {
            ...product,
            price: price, // Usar preço com taxa aplicada
            originalPrice: basePrice // Preservar preço original
          },
          quantity,
          totalPrice
        });
      }
      
      debugLog('addProduct result', { productId: product.id, newQuantity: newMap.get(product.id)?.quantity });
      return newMap;
    });
  }, [debugLog, platformTax]);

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
        const basePrice = selection.product.originalPrice || selection.product.price || 0;
        // Aplicar taxa da plataforma no preço se fornecida
        const price = platformTax > 0 ? basePrice * (1 + platformTax / 100) : basePrice;
        newMap.set(productId, {
          ...selection,
          product: {
            ...selection.product,
            price: price
          },
          quantity: newQuantity,
          totalPrice: price * newQuantity
        });
      }
      
      return newMap;
    });
  }, [platformTax]);

  const removeProduct = useCallback((productId: string) => {
    setSelectedProducts(prev => {
      const newMap = new Map(prev);
      newMap.delete(productId);
      return newMap;
    });
  }, []);

  // Sync function for external removal by unique ID (used for cart removal)
  const removeByUniqueId = useCallback((uniqueId: string) => {
    debugLog('removeByUniqueId called', { uniqueId });
    
    setSelectedProducts(prev => {
      const newMap = new Map(prev);
      const sizeBefore = newMap.size;
      
      // Find and remove product by matching ID
      for (const [key, selection] of newMap.entries()) {
        if (selection.product.id === uniqueId) {
          newMap.delete(key);
          debugLog('removeByUniqueId success', { removedKey: key, uniqueId });
          break;
        }
      }
      
      debugLog('removeByUniqueId result', { 
        sizeBefore, 
        sizeAfter: newMap.size, 
        removed: sizeBefore > newMap.size 
      });
      
      return newMap;
    });
  }, [debugLog]);

  const getTotalPrice = useCallback((): number => {
    return Array.from(selectedProducts.values()).reduce((total, selection) => {
      return total + selection.totalPrice;
    }, 0);
  }, [selectedProducts]);

  const getSelectedProductsWithQuantity = useCallback((): DisposableProductWithQuantity[] => {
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

  // Consistent array return (matching DecorationProducts)
  const selectedProductsArray = useMemo(() => {
    const array = Array.from(selectedProducts.values());
    debugLog('selectedProductsArray updated', { count: array.length });
    return array;
  }, [selectedProducts, debugLog]);

  return {
    products,
    groupedProducts,
    selectedProducts: selectedProductsArray,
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
