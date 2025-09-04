
import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Minus, Plus, Check, X, ChevronDown, ChevronUp } from "lucide-react";
import { formatCurrency } from "../../utils/formatters";
import { DisposableProductGroup, DisposableProduct } from "../../types/disposableTypes";

interface DisposableProductGridProps {
  groupedProducts: DisposableProductGroup[];
  onAddProduct: (product: DisposableProduct, quantity?: number) => void;
  selectedProducts?: any[];
  onRemoveProduct?: (productId: string) => void;
}

export const DisposableProductGrid: React.FC<DisposableProductGridProps> = ({
  groupedProducts,
  onAddProduct,
  selectedProducts = [],
  onRemoveProduct
}) => {
  const [quantities, setQuantities] = useState<{ [key: string]: number }>({});
  const [expandedCards, setExpandedCards] = useState<{ [key: string]: boolean }>({});

  const getQuantity = (productId: string) => quantities[productId] || 0;

  const updateQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity < 0) return;
    setQuantities(prev => ({
      ...prev,
      [productId]: newQuantity
    }));
  };

  const toggleCardExpansion = (productGroupId: string) => {
    setExpandedCards(prev => ({
      ...prev,
      [productGroupId]: !prev[productGroupId]
    }));
  };

  const isProductSelected = (productGroup: DisposableProductGroup) => {
    return productGroup.variants.some(variant => 
      selectedProducts.some(selected => selected.product.id === variant.id)
    );
  };

  const getSelectedQuantities = (productGroup: DisposableProductGroup) => {
    const selectedVariants = productGroup.variants.filter(variant =>
      selectedProducts.some(selected => selected.product.id === variant.id)
    );
    
    return selectedVariants.map(variant => {
      const selection = selectedProducts.find(selected => selected.product.id === variant.id);
      return {
        variant: variant.sub_product || variant.seller || 'Padrão',
        quantity: selection?.quantity || 1
      };
    });
  };

  // Função corrigida: verifica TODAS as variantes, não apenas as visíveis
  const hasValidQuantity = (productGroup: DisposableProductGroup) => {
    return productGroup.variants.some(variant => getQuantity(variant.id) > 0);
  };

  // Função corrigida: processa TODAS as variantes com quantidade > 0
  const handleSelectProduct = (productGroup: DisposableProductGroup) => {
    console.log("Selecting product group:", productGroup.product_name);
    
    let selectedCount = 0;
    productGroup.variants.forEach(variant => {
      const quantity = getQuantity(variant.id);
      if (quantity > 0) {
        console.log(`Adding variant ${variant.id} (${variant.sub_product || variant.seller || 'default'}) with quantity ${quantity}`);
        onAddProduct(variant, quantity);
        selectedCount++;
      }
    });
    
    console.log(`Total variants selected: ${selectedCount}`);
    
    // Limpar as quantidades após selecionar
    const newQuantities = { ...quantities };
    productGroup.variants.forEach(variant => {
      if (getQuantity(variant.id) > 0) {
        newQuantities[variant.id] = 0;
      }
    });
    setQuantities(newQuantities);
  };

  const handleRemoveProduct = (productGroup: DisposableProductGroup) => {
    if (onRemoveProduct) {
      productGroup.variants.forEach(variant => {
        onRemoveProduct(variant.id);
      });
    }
  };

  const getVariantsToShow = (productGroup: DisposableProductGroup) => {
    const isSelected = isProductSelected(productGroup);
    const isExpanded = expandedCards[productGroup.product_id];
    
    // If selected, show all selected variants
    if (isSelected) {
      return productGroup.variants.filter(variant =>
        selectedProducts.some(selected => selected.product.id === variant.id)
      );
    }
    
    // If not selected, show based on expanded state
    return isExpanded ? productGroup.variants : [productGroup.variants[0]];
  };

  // Função para mostrar resumo das quantidades selecionadas
  const getQuantitySummary = (productGroup: DisposableProductGroup) => {
    const variantsWithQuantity = productGroup.variants.filter(variant => getQuantity(variant.id) > 0);
    if (variantsWithQuantity.length === 0) return null;
    
    return variantsWithQuantity.map(variant => ({
      name: variant.sub_product || variant.seller || 'Padrão',
      quantity: getQuantity(variant.id)
    }));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {groupedProducts.map((productGroup) => {
        const isSelected = isProductSelected(productGroup);
        const selectedQuantities = getSelectedQuantities(productGroup);
        const isExpanded = expandedCards[productGroup.product_id];
        const hasMultipleVariants = productGroup.variants.length > 1;
        const variantsToShow = getVariantsToShow(productGroup);
        const canSelect = hasValidQuantity(productGroup);
        const quantitySummary = getQuantitySummary(productGroup);
        
        return (
          <Card 
            key={productGroup.product_id} 
            className={`transition-all duration-200 flex flex-col ${
              isSelected 
                ? 'border-green-500 bg-green-50 shadow-md' 
                : 'hover:shadow-md border-gray-200'
            }`}
          >
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between">
                <CardTitle className="text-lg">{productGroup.product_name}</CardTitle>
                {isSelected && (
                  <div className="bg-green-500 rounded-full p-1">
                    <Check className="h-4 w-4 text-white" />
                  </div>
                )}
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4 flex-1 flex flex-col">
              {!isSelected ? (
                <>
                  <div className="flex-1">
                    {variantsToShow.map((variant) => (
                      <div key={variant.id} className="flex items-center justify-between py-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            {variant.sub_product && (
                              <Badge variant="outline" className="text-xs">
                                {variant.sub_product}
                              </Badge>
                            )}
                            {variant.seller && (
                              <Badge variant="secondary" className="text-xs">
                                {variant.seller}
                              </Badge>
                            )}
                            {variant.material && (
                              <Badge variant="secondary" className="text-xs">
                                {variant.material}
                              </Badge>
                            )}
                          </div>
                          <p className="font-semibold text-primary">
                            {formatCurrency(variant.price.toString())}
                          </p>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQuantity(variant.id, getQuantity(variant.id) - 1)}
                            disabled={getQuantity(variant.id) <= 0}
                            className="h-8 w-8 p-0"
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          
                          <span className="w-8 text-center font-medium">
                            {getQuantity(variant.id)}
                          </span>
                          
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQuantity(variant.id, getQuantity(variant.id) + 1)}
                            className="h-8 w-8 p-0"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Resumo das quantidades selecionadas */}
                  {quantitySummary && quantitySummary.length > 0 && (
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-sm font-medium text-blue-800 mb-2">Será selecionado:</p>
                      {quantitySummary.map((item, index) => (
                        <div key={index} className="flex justify-between text-sm text-blue-700">
                          <span>{item.name}</span>
                          <span>{item.quantity}x</span>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className="mt-auto space-y-2">
                    {hasMultipleVariants && !isExpanded && (
                      <Button
                        variant="ghost"
                        onClick={() => toggleCardExpansion(productGroup.product_id)}
                        className="w-full text-sm text-primary hover:bg-primary/5"
                        size="sm"
                      >
                        <ChevronDown className="h-4 w-4 mr-2" />
                        Mais opções ({productGroup.variants.length - 1})
                      </Button>
                    )}
                    
                    {hasMultipleVariants && isExpanded && (
                      <Button
                        variant="ghost"
                        onClick={() => toggleCardExpansion(productGroup.product_id)}
                        className="w-full text-sm text-primary hover:bg-primary/5"
                        size="sm"
                      >
                        <ChevronUp className="h-4 w-4 mr-2" />
                        Menos opções
                      </Button>
                    )}
                    
                    <Button
                      onClick={() => handleSelectProduct(productGroup)}
                      className="w-full"
                      size="lg"
                      disabled={!canSelect}
                    >
                      Selecionar{quantitySummary && quantitySummary.length > 1 ? ` (${quantitySummary.length} variantes)` : ''}
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex-1">
                    {selectedQuantities.map((item, index) => (
                      <div key={index} className="flex items-center justify-between py-2">
                        <div className="flex-1">
                          <Badge variant="outline" className="text-xs mb-1">
                            {item.variant}
                          </Badge>
                        </div>
                        <div className="text-right">
                          <span className="font-medium">{item.quantity}x</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="space-y-2 mt-auto">
                    <Button
                      variant="default"
                      className="w-full bg-green-500 hover:bg-green-600 text-white"
                      size="lg"
                      disabled
                    >
                      <Check className="h-4 w-4 mr-2" />
                      Selecionado
                    </Button>
                    
                    <Button
                      variant="outline"
                      onClick={() => handleRemoveProduct(productGroup)}
                      className="w-full border-red-500 text-red-500 hover:bg-red-50"
                      size="lg"
                    >
                      <X className="h-4 w-4 mr-2" />
                      Remover
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
