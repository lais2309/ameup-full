
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Minus, Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "../../utils/formatters";
import { DisposableSelection } from "../../types/disposableTypes";

interface DisposableSelectionSummaryProps {
  selectedProducts: DisposableSelection[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveProduct: (productId: string) => void;
  totalPrice: number;
}

export const DisposableSelectionSummary: React.FC<DisposableSelectionSummaryProps> = ({
  selectedProducts,
  onUpdateQuantity,
  onRemoveProduct,
  totalPrice
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Produtos Selecionados ({selectedProducts.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {selectedProducts.map((selection) => (
          <div 
            key={selection.product.id} 
            className="flex items-center justify-between p-3 border rounded-lg bg-gray-50"
          >
            <div className="flex-1 min-w-0">
              <h5 className="font-medium text-sm">{selection.product.product_name}</h5>
              
              <div className="flex flex-wrap gap-1 mt-1">
                {selection.product.sub_product && (
                  <Badge variant="outline" className="text-xs">
                    {selection.product.sub_product}
                  </Badge>
                )}
                {selection.product.seller && (
                  <Badge variant="secondary" className="text-xs">
                    {selection.product.seller}
                  </Badge>
                )}
                {selection.product.material && (
                  <Badge variant="secondary" className="text-xs">
                    {selection.product.material}
                  </Badge>
                )}
              </div>
              
              <p className="text-xs text-muted-foreground mt-1">
                {formatCurrency(selection.product.price.toString())} cada
              </p>
            </div>
            
            <div className="flex items-center gap-3 ml-4">
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onUpdateQuantity(selection.product.id, selection.quantity - 1)}
                  disabled={selection.quantity <= 1}
                  className="h-8 w-8 p-0"
                >
                  <Minus className="h-3 w-3" />
                </Button>
                
                <Input
                  type="number"
                  value={selection.quantity}
                  onChange={(e) => onUpdateQuantity(selection.product.id, parseInt(e.target.value) || 0)}
                  className="w-16 text-center h-8"
                  min="0"
                />
                
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onUpdateQuantity(selection.product.id, selection.quantity + 1)}
                  className="h-8 w-8 p-0"
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
              
              <div className="text-right min-w-0">
                <p className="font-semibold text-sm">
                  {formatCurrency(selection.totalPrice.toString())}
                </p>
              </div>
              
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onRemoveProduct(selection.product.id)}
                className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ))}
        
        <div className="border-t pt-4 flex justify-between items-center">
          <span className="font-semibold">Total dos Descartáveis:</span>
          <span className="font-bold text-lg text-primary">
            {formatCurrency(totalPrice.toString())}
          </span>
        </div>
      </CardContent>
    </Card>
  );
};
