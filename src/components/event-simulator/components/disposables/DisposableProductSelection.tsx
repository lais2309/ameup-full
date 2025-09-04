import React from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useDisposableProducts } from "../../hooks/useDisposableProducts";
import { DisposableProductGrid } from "./DisposableProductGrid";
import { DisposableSelectionSummary } from "./DisposableSelectionSummary";
import { DisposableProductWithQuantity } from "../../utils/disposableProductsApi";

interface DisposableProductSelectionProps {
  guestCount: number;
  onSelectionChange?: (totalPrice: number, products: DisposableProductWithQuantity[]) => void;
  onContinue?: () => void;
}

export const DisposableProductSelection: React.FC<DisposableProductSelectionProps> = ({
  guestCount,
  onSelectionChange,
  onContinue
}) => {
  const {
    groupedProducts,
    selectedProducts,
    loading,
    error,
    addProduct,
    updateQuantity,
    removeProduct,
    getTotalPrice,
    getSelectedProductsWithQuantity
  } = useDisposableProducts();

  React.useEffect(() => {
    if (onSelectionChange) {
      const productsWithQuantity = getSelectedProductsWithQuantity();
      onSelectionChange(getTotalPrice(), productsWithQuantity);
    }
  }, [selectedProducts, getTotalPrice, onSelectionChange, getSelectedProductsWithQuantity]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Carregando produtos...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600 mb-4">{error}</p>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DisposableProductGrid
        groupedProducts={groupedProducts}
        onAddProduct={addProduct}
        selectedProducts={selectedProducts}
        onRemoveProduct={removeProduct}
      />

      {selectedProducts.length > 0 && (
        <DisposableSelectionSummary
          selectedProducts={selectedProducts}
          onUpdateQuantity={updateQuantity}
          onRemoveProduct={removeProduct}
          totalPrice={getTotalPrice()}
        />
      )}

      {selectedProducts.length > 0 && onContinue && (
        <div className="flex justify-end">
          <Button onClick={onContinue} size="lg">
            Continuar
          </Button>
        </div>
      )}
    </div>
  );
};
