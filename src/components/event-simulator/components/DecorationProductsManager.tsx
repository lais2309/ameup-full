import { useState, useEffect, useRef, useMemo, useCallback, forwardRef, useImperativeHandle } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { ImageCarousel } from '@/components/ui/image-carousel';
import { ImageGalleryModal } from '@/components/ui/image-gallery-modal';
import { UnifiedCategoryFilter } from '@/components/ui/unified-category-filter';
import { UnifiedColorFilter } from '@/components/ui/unified-color-filter';
import { Loader2, Plus, Minus, AlertCircle } from 'lucide-react';
import { DecorationProduct } from '../types/decorationTypes';
import { useDecorationProducts } from '../hooks/useDecorationProducts';

interface DecorationProductsManagerProps {
  onItemsChange?: (items: DecorationProduct[]) => void;
  guestCount?: number;
  selectedProductFilters?: string[];
  onProductFiltersChange?: (filters: string[]) => void;
  selectedColorFilters?: string[];
  onColorFiltersChange?: (filters: string[]) => void;
  initialSelectedItems?: any[];
  platformTax?: number;
}

// Exposed methods via ref
export interface DecorationProductsManagerRef {
  removeByUniqueId: (uniqueId: string) => void;
}

export const DecorationProductsManager = forwardRef<DecorationProductsManagerRef, DecorationProductsManagerProps>(({ 
  onItemsChange, 
  guestCount,
  selectedProductFilters = [],
  onProductFiltersChange,
  selectedColorFilters = [],
  onColorFiltersChange,
  initialSelectedItems = [],
  platformTax = 0
}, ref) => {
  const {
    products,
    groupedProducts,
    selectedProducts,
    loading,
    error,
    addProduct,
    updateQuantity,
    removeProduct,
    removeByUniqueId,
    getTotalPrice
  } = useDecorationProducts(platformTax);

  const [filteredProducts, setFilteredProducts] = useState<DecorationProduct[]>([]);
  const [availableProducts, setAvailableProducts] = useState<string[]>([]);
  const [viewingItem, setViewingItem] = useState<DecorationProduct | null>(null);
  const [galleryModal, setGalleryModal] = useState<{ 
    isOpen: boolean; 
    images: string[]; 
    initialIndex: number; 
    alt: string;
  }>({ isOpen: false, images: [], initialIndex: 0, alt: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;
  
  // Ref para a seção de produtos
  const productsRef = useRef<HTMLDivElement>(null);
  
  // Flag para controlar inicialização e evitar loops infinitos
  const isInitializingRef = useRef(true);
  const hasInitializedRef = useRef(false);
  
  // INTELLIGENT DEBOUNCE: Flags to prevent callback spam and item resurrection  
  const ignoreNextCallbackRef = useRef(false);
  const lastCallbackDataRef = useRef<string>('');
  const lastCallbackTimeRef = useRef(0);
  const callbackCountRef = useRef(0);
  
  // Enhanced removeByUniqueId with ignore flag
  const enhancedRemoveByUniqueId = useCallback((uniqueId: string) => {
    console.log(`🎯 DECORATION Manager - enhancedRemoveByUniqueId called for: ${uniqueId}`);
    
    // Set flag to ignore next callback (prevent resurrection)
    ignoreNextCallbackRef.current = true;
    console.log(`🎯 DECORATION Manager - Set ignoreNextCallback = true`);
    
    // Call original removeByUniqueId
    removeByUniqueId(uniqueId);
    
    // Reset flag after a delay to allow for normal operations
    setTimeout(() => {
      ignoreNextCallbackRef.current = false;
      console.log(`🎯 DECORATION Manager - Reset ignoreNextCallback = false`);
    }, 1000);
  }, [removeByUniqueId]);
  
  // Expose methods via ref for external synchronization
  useImperativeHandle(ref, () => ({
    removeByUniqueId: enhancedRemoveByUniqueId
  }), [enhancedRemoveByUniqueId]);

  // Function to extract product name before hyphen
  const getSimplifiedProductName = (productName: string): string => {
    const hyphenIndex = productName.indexOf('–');
    if (hyphenIndex !== -1) {
      return productName.substring(0, hyphenIndex).trim();
    }
    const dashIndex = productName.indexOf('-');
    if (dashIndex !== -1) {
      return productName.substring(0, dashIndex).trim();
    }
    return productName.trim();
  };

  // Extrair produtos únicos para filtros
  useEffect(() => {
    if (products.length > 0) {
      const uniqueProducts = [...new Set(products.map(p => getSimplifiedProductName(p.product)).filter(Boolean))].sort();
      setAvailableProducts(uniqueProducts);
    }
  }, [products]);

  // Aplicar filtros
  useEffect(() => {
    let filtered = products;

    if (selectedProductFilters.length > 0) {
      filtered = filtered.filter(product => 
        selectedProductFilters.includes(getSimplifiedProductName(product.product))
      );
    }

    if (selectedColorFilters.length > 0) {
      filtered = filtered.filter(product => {
        const productColor = product.color?.toLowerCase() || '';
        return selectedColorFilters.some(filter => 
          productColor.includes(filter.toLowerCase())
        );
      });
    }

    setFilteredProducts(filtered);
    setCurrentPage(1);
  }, [products, selectedProductFilters, selectedColorFilters]);

  // Initialize with pre-selected items when they become available
  useEffect(() => {
    if (initialSelectedItems.length > 0 && products.length > 0 && !loading && !hasInitializedRef.current) {
      console.log('🎯 DECORATION Manager - Inicializando produtos...');
      
      isInitializingRef.current = true;
      
      initialSelectedItems.forEach((item) => {
        const product = products.find(p => p.id === item.id);
        if (product) {
          addProduct(product, item.quantity || 1);
        }
      });
      
      hasInitializedRef.current = true;
      // Aguarda um tick para garantir que todas as atualizações foram processadas
      setTimeout(() => {
        isInitializingRef.current = false;
        console.log('🎯 DECORATION Manager - Inicialização completa, habilitando callbacks');
      }, 0);
    } else if (initialSelectedItems.length === 0 && products.length > 0 && !loading && !hasInitializedRef.current) {
      // Se não há itens iniciais, marca como inicializado imediatamente
      console.log('🎯 DECORATION Manager - Sem itens iniciais, marcando como inicializado');
      hasInitializedRef.current = true;
      isInitializingRef.current = false;
    }
  }, [initialSelectedItems, products, loading]);

  // Notify parent component when selected items change (com proteção contra loops)
  const selectedProductsArray = useMemo(() => Array.from(selectedProducts.values()), [selectedProducts]);
  
  const memoizedSelectedItems = useMemo(() => {
    return selectedProductsArray.map(selection => ({
      ...selection.product,
      name: selection.product.product,
      quantity: selection.quantity,
      totalPrice: selection.totalPrice,
      price: selection.product.price,
      image_url: selection.product.image_url,
      units: selection.product.units // Include units field
    }));
  }, [selectedProductsArray]);

  useEffect(() => {
    const now = Date.now();
    const timeSinceLastCallback = now - lastCallbackTimeRef.current;
    const currentDataString = JSON.stringify(memoizedSelectedItems);
    
    // Check if we should ignore this callback (resurrection prevention)
    if (ignoreNextCallbackRef.current) {
      console.log('🎯 DECORATION Manager - Ignoring callback due to external removal');
      return;
    }
    
    // Deep comparison - only proceed if data actually changed
    if (lastCallbackDataRef.current === currentDataString) {
      console.log('🎯 DECORATION Manager - No actual data change, skipping callback');
      return;
    }
    
    // Reset counter if enough time has passed
    if (timeSinceLastCallback > 1000) {
      callbackCountRef.current = 0;
    }
    
    // Prevent callback spam (max 3 calls per second)
    if (callbackCountRef.current > 3 && timeSinceLastCallback < 1000) {
      console.warn('🚨 DECORATION Manager - Callback spam detectado, bloqueando');
      return;
    }
    
    // Update tracking variables
    lastCallbackDataRef.current = currentDataString;
    lastCallbackTimeRef.current = now;
    
    // Só notifica após inicialização estar completa
    if (!isInitializingRef.current && hasInitializedRef.current && onItemsChange) {
      console.log('🎯 DECORATION Manager - Notificando parent, produtos:', memoizedSelectedItems.length);
      console.log('🎯 DECORATION Manager - Items being sent:', memoizedSelectedItems);
      console.log('🎯 DECORATION Manager - Estado flags:', { 
        isInitializing: isInitializingRef.current, 
        hasInitialized: hasInitializedRef.current,
        ignoreNextCallback: ignoreNextCallbackRef.current,
        callbackCount: callbackCountRef.current
      });
      onItemsChange(memoizedSelectedItems);
      callbackCountRef.current++;
    } else {
      console.log('🎯 DECORATION Manager - Callback bloqueado:', { 
        isInitializing: isInitializingRef.current, 
        hasInitialized: hasInitializedRef.current,
        hasCallback: !!onItemsChange,
        itemsCount: memoizedSelectedItems.length,
        ignoreNextCallback: ignoreNextCallbackRef.current
      });
    }
  }, [memoizedSelectedItems, onItemsChange]);

  const handleProductFilterToggle = (productName: string) => {
    if (!onProductFiltersChange) return;
    
    const newFilters = selectedProductFilters.includes(productName)
      ? selectedProductFilters.filter(f => f !== productName)
      : [...selectedProductFilters, productName];
    
    onProductFiltersChange(newFilters);
  };

  const handleColorFilterToggle = (color: string) => {
    if (!onColorFiltersChange) return;
    
    const newFilters = selectedColorFilters.includes(color)
      ? selectedColorFilters.filter(f => f !== color)
      : [...selectedColorFilters, color];
    
    onColorFiltersChange(newFilters);
  };

  const getProductImages = (product: DecorationProduct): string[] => {
    const images: string[] = [];
    
    // Adicionar image_urls se existir
    if (product.image_urls && product.image_urls.length > 0) {
      images.push(...product.image_urls);
    }
    
    // Adicionar image_url como fallback se não tiver image_urls
    if (images.length === 0 && product.image_url) {
      images.push(product.image_url);
    }
    
    // Se ainda não tiver imagens, usar placeholder
    if (images.length === 0) {
      images.push('https://images.unsplash.com/photo-1556909045-f7c3c6b0fb8d?w=400&h=400&fit=crop');
    }
    
    return images;
  };

  const handleImageClick = (product: DecorationProduct, imageUrl: string, imageIndex: number) => {
    const images = getProductImages(product);
    setGalleryModal({
      isOpen: true,
      images,
      initialIndex: imageIndex,
      alt: product.product
    });
  };

  const getAvailableStock = (product: DecorationProduct): number => {
    return product.units_stock || 0;
  };

  const isOutOfStock = (product: DecorationProduct): boolean => {
    return getAvailableStock(product) === 0;
  };

  const canAddMore = (product: DecorationProduct): boolean => {
    const currentQuantity = getItemQuantity(product);
    const availableStock = getAvailableStock(product);
    return currentQuantity < availableStock;
  };

  const handleAddItem = (product: DecorationProduct) => {
    if (!canAddMore(product)) return;
    
    const existingSelection = selectedProducts.find(s => s.product.id === product.id);
    if (existingSelection) {
      const newQuantity = existingSelection.quantity + 1;
      const maxStock = getAvailableStock(product);
      if (newQuantity <= maxStock) {
        updateQuantity(product.id, newQuantity);
      }
    } else {
      if (getAvailableStock(product) > 0) {
        addProduct(product, 1);
        
        // Cache the decoration product image when selected
        import('@/utils/sessionStorage').then(({ cacheItemImage, generateItemCacheKey }) => {
          try {
            const cacheKey = generateItemCacheKey('decoracao', product);
            const imageUrl = product.image_url || '';
            if (imageUrl) {
              cacheItemImage('decoracao', cacheKey, imageUrl);
            }
          } catch (error) {
            console.error('Error caching decoration product image:', error);
          }
        });
      }
    }
  };

  const handleRemoveItem = (product: DecorationProduct) => {
    const existingSelection = selectedProducts.find(s => s.product.id === product.id);
    if (existingSelection) {
      if (existingSelection.quantity > 1) {
        updateQuantity(product.id, existingSelection.quantity - 1);
      } else {
        removeProduct(product.id);
      }
    }
  };

  const isItemSelected = (product: DecorationProduct): boolean => {
    return selectedProducts.some(s => s.product.id === product.id);
  };

  const getItemQuantity = (product: DecorationProduct): number => {
    const selection = selectedProducts.find(s => s.product.id === product.id);
    return selection?.quantity || 0;
  };

  const handleViewDetails = (product: DecorationProduct) => {
    setViewingItem(product);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll para o início da seção de produtos ao invés do topo da página
    productsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Carregando produtos de decoração...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center p-8">
        <p className="text-red-600">{error}</p>
        <Button onClick={() => window.location.reload()} className="mt-4">
          Tentar novamente
        </Button>
      </div>
    );
  }

  // Pagination logic
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Preparar dados para os componentes unificados
  const colorOptions = [
    { name: 'Dourado', value: 'dourado', colorCode: '#ffd700' },
    { name: 'Prata', value: 'prata', colorCode: '#c0c0c0' },
    { name: 'Rosa', value: 'rosa', colorCode: '#ff69b4' },
    { name: 'Azul', value: 'azul', colorCode: '#0000ff' },
    { name: 'Verde', value: 'verde', colorCode: '#008000' },
    { name: 'Vermelho', value: 'vermelho', colorCode: '#ff0000' },
    { name: 'Branco', value: 'branco', colorCode: '#ffffff' },
    { name: 'Preto', value: 'preto', colorCode: '#000000' }
  ];

  return (
    <div className="w-full">
      <div className="space-y-6">
        {/* Header */}
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2 heading-2">
            Produtos de Decoração
          </h2>
          <p className="text-gray-600 font-normal">
            Escolha os itens de decoração necessários para seu evento ({filteredProducts.length} produtos disponíveis)
          </p>
        </div>

        {/* Personalization Section */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              🎨 Personalize sua Decoração
            </CardTitle>
            <p className="text-sm text-gray-600 font-normal">
              Escolha os produtos e cores necessários
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Product Categories Filter */}
            <UnifiedCategoryFilter
              title="Tipos de produtos"
              items={availableProducts}
              selectedItems={selectedProductFilters}
              onItemToggle={handleProductFilterToggle}
            />

            {/* Color Filter */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-medium text-gray-700">Escolha das cores</h3>
                {selectedColorFilters.length > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {selectedColorFilters.length}/3
                  </Badge>
                )}
              </div>
              
              <div className="flex flex-wrap gap-2">
                {colorOptions.map((color) => {
                  const isSelected = selectedColorFilters.includes(color.value);
                  const isDisabled = !isSelected && selectedColorFilters.length >= 3;
                  
                  return (
                    <Button
                      key={color.value}
                      variant="outline"
                      size="sm"
                      disabled={isDisabled}
                      onClick={() => handleColorFilterToggle(color.value)}
                      className={`w-10 h-10 p-0 rounded-full ${
                        isSelected
                          ? 'ring-2 ring-primary ring-offset-2'
                          : 'border-gray-300 hover:border-gray-400'
                      } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                      title={color.name}
                    >
                      <div
                        className="w-6 h-6 rounded-full"
                        style={{ 
                          backgroundColor: color.colorCode,
                          border: color.name === 'Branco' ? '1px solid #ccc' : undefined
                        }}
                      />
                    </Button>
                  );
                })}

                {/* Multicolor */}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!selectedColorFilters.includes('multicolor') && selectedColorFilters.length >= 3}
                  onClick={() => handleColorFilterToggle('multicolor')}
                  className={`w-10 h-10 p-0 rounded-full ${
                    selectedColorFilters.includes('multicolor')
                      ? 'ring-2 ring-primary ring-offset-2'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                  title="Multicolor"
                >
                  <div
                    className="w-6 h-6 rounded-full"
                    style={{ 
                      background: 'linear-gradient(45deg, #ff0000 0%, #ff8000 16.66%, #ffff00 33.33%, #00ff00 50%, #0000ff 66.66%, #8000ff 83.33%, #ff0080 100%)'
                    }}
                  />
                </Button>
              </div>
              
              <p className="text-xs text-muted-foreground">
                Selecione até 3 cores
              </p>
            </div>

            {/* Clear filters */}
            {(selectedProductFilters.length > 0 || selectedColorFilters.length > 0) && (
              <div className="flex flex-wrap gap-2">
                {selectedProductFilters.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onProductFiltersChange?.([])}
                    className="text-xs"
                  >
                    Limpar produtos
                  </Button>
                )}
                {selectedColorFilters.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onColorFiltersChange?.([])}
                    className="text-xs"
                  >
                    Limpar cores
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Lista de Produtos - Adicionar ref aqui */}
        <div ref={productsRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {paginatedProducts.map((product) => {
          const quantity = getItemQuantity(product);
          const availableStock = getAvailableStock(product);
          const outOfStock = isOutOfStock(product);
          const canAddMoreItems = canAddMore(product);
          const images = getProductImages(product);
          
            return (
              <Card key={product.id} className={`relative ${outOfStock ? 'opacity-50' : ''}`}>
                <CardHeader className="pb-2">
                 {images.length > 0 && (
                    <div className="mb-3">
                      <ImageCarousel
                        images={images}
                        alt={product.product}
                        onImageClick={(imageUrl, imageIndex) => handleImageClick(product, imageUrl, imageIndex)}
                      />
                    </div>
                  )}
                  <CardTitle className="text-sm leading-tight">
                    {product.product}{product.sub_product ? ` ${product.sub_product}` : ''}
                  </CardTitle>
                </CardHeader>
              
              <CardContent className="space-y-3">
                 <div className="space-y-1 text-sm">
                   {product.units && (
                     <p><span className="font-medium">Unidades:</span> {product.units}</p>
                   )}
                   {product.color && (
                     <p><span className="font-medium">Cor:</span> {product.color}</p>
                   )}
                   {product.size && (
                     <p><span className="font-medium">Tamanho:</span> {product.size}</p>
                   )}
                   {product.material && (
                     <p><span className="font-medium">Material:</span> {product.material}</p>
                   )}
                 </div>

                {/* Stock Information */}
                <div className="text-xs text-gray-600">
                  {availableStock > 0 ? (
                    <span>Estoque disponível: {availableStock} unidades</span>
                  ) : (
                    <span className="text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                   Acabou… mas já estamos repondo
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between">
                   <Badge variant="secondary" className="text-sm font-medium">
                     R$ {((product.price || 0) * (1 + platformTax / 100))?.toFixed(2)?.replace('.', ',') || '0,00'}
                   </Badge>
                </div>

                  <div className="flex flex-col gap-2">
                    {quantity > 0 ? (
                      <>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRemoveItem(product)}
                            className="flex-1"
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <span className="px-2 text-sm font-medium">{quantity}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAddItem(product)}
                            disabled={!canAddMoreItems}
                            className="flex-1"
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                        {quantity >= availableStock && availableStock > 0 && (
                          <p className="text-xs text-amber-600 text-center">
                            Você já selecionou a quantidade máxima disponível para este item.
                          </p>
                        )}
                      </>
                    ) : (
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleAddItem(product)}
                        disabled={outOfStock}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        {outOfStock ? 'Indisponível' : 'Adicionar'}
                      </Button>
                    )}
                  </div>
              </CardContent>
            </Card>
          );
          })}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center mt-6">
            <Pagination>
              <PaginationContent>
                {currentPage > 1 && (
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => handlePageChange(currentPage - 1)}
                      className="cursor-pointer"
                    />
                  </PaginationItem>
                )}
                
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pageNumber = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                  if (pageNumber <= totalPages) {
                    return (
                      <PaginationItem key={pageNumber}>
                        <PaginationLink
                          onClick={() => handlePageChange(pageNumber)}
                          isActive={currentPage === pageNumber}
                          className="cursor-pointer"
                        >
                          {pageNumber}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  }
                  return null;
                })}
                
                {currentPage < totalPages && (
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => handlePageChange(currentPage + 1)}
                      className="cursor-pointer"
                    >
                      <span>Próxima</span>
                    </PaginationNext>
                  </PaginationItem>
                )}
              </PaginationContent>
            </Pagination>
          </div>
        )}

        {filteredProducts.length === 0 && (selectedProductFilters.length > 0 || selectedColorFilters.length > 0) && (
          <div className="text-center py-8">
            <p className="text-gray-600 mb-4">
              Nenhum produto encontrado com os filtros selecionados.
            </p>
            <Button
              variant="outline"
              onClick={() => {
                onProductFiltersChange?.([]);
                onColorFiltersChange?.([]);
              }}
            >
              Limpar filtros
            </Button>
          </div>
        )}

      {/* Modal de Detalhes */}
      <Dialog open={!!viewingItem} onOpenChange={() => setViewingItem(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{viewingItem?.product}</DialogTitle>
            <DialogDescription>Detalhes do produto</DialogDescription>
          </DialogHeader>
          
          {viewingItem && (
            <div className="space-y-4">
              {viewingItem.image_url && (
                <img
                  src={viewingItem.image_url}
                  alt={viewingItem.product}
                  className="w-full h-64 object-cover rounded-lg"
                  onError={(e) => {
                    e.currentTarget.src = 'https://images.unsplash.com/photo-1556909045-f7c3c6b0fb8d?w=400&h=400&fit=crop';
                  }}
                />
              )}
              
               <div className="grid grid-cols-2 gap-4 text-sm">
                 <div>
                   <span className="font-medium">Produto:</span>
                   <p>{viewingItem.product}</p>
                 </div>
                 {viewingItem.units && (
                   <div>
                     <span className="font-medium">Unidades:</span>
                     <p>{viewingItem.units}</p>
                   </div>
                 )}
                 {viewingItem.color && (
                   <div>
                     <span className="font-medium">Cor:</span>
                     <p>{viewingItem.color}</p>
                   </div>
                 )}
                 {viewingItem.size && (
                   <div>
                     <span className="font-medium">Tamanho:</span>
                     <p>{viewingItem.size}</p>
                   </div>
                 )}
                 {viewingItem.material && (
                   <div>
                     <span className="font-medium">Material:</span>
                     <p>{viewingItem.material}</p>
                   </div>
                 )}
                 <div>
                   <span className="font-medium">Preço:</span>
                   <p>R$ {((viewingItem.price || 0) * (1 + platformTax / 100))?.toFixed(2)?.replace('.', ',') || '0,00'}</p>
                 </div>
               </div>

              {/* Stock Information in Modal */}
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-1">Estoque</p>
                {getAvailableStock(viewingItem) > 0 ? (
                  <p className="text-sm text-green-600">
                    {getAvailableStock(viewingItem)} unidades disponíveis
                  </p>
                ) : (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    Acabou… mas já estamos repondo
                  </p>
                )}
              </div>
              
              <div className="flex gap-2 pt-4">
                {getItemQuantity(viewingItem) > 0 ? (
                  <>
                    <div className="flex items-center gap-2 flex-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRemoveItem(viewingItem)}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="px-4 text-sm font-medium">
                        {getItemQuantity(viewingItem)}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddItem(viewingItem)}
                        disabled={!canAddMore(viewingItem)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    {getItemQuantity(viewingItem) >= getAvailableStock(viewingItem) && getAvailableStock(viewingItem) > 0 && (
                      <p className="text-xs text-amber-600 text-center mt-2 w-full">
                        Quantidade máxima atingida.
                      </p>
                    )}
                  </>
                ) : (
                  <Button
                    onClick={() => handleAddItem(viewingItem)}
                    disabled={isOutOfStock(viewingItem)}
                    className="flex-1"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {isOutOfStock(viewingItem) ? 'Indisponível' : 'Adicionar ao carrinho'}
                  </Button>
                )}
              </div>
            </div>
          )}
          </DialogContent>
        </Dialog>
        </div>

      {/* Image Gallery Modal */}
      <ImageGalleryModal
        isOpen={galleryModal.isOpen}
        onClose={() => setGalleryModal({ ...galleryModal, isOpen: false })}
        images={galleryModal.images}
        initialIndex={galleryModal.initialIndex}
        alt={galleryModal.alt}
      />
    </div>
  );
});
