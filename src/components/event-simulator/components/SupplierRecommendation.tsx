
import React from "react";
import { SupplierOption, FinalSelection } from "../types";
import { SupplierCard } from "./supplier/SupplierCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "../utils/formatters";

interface SupplierRecommendationProps {
  categoryId: string;
  supplierOptions: SupplierOption[];
  onSelectSupplier: (supplier: SupplierOption) => void;
  guestCount: number;
  eventType: string;
}

export const SupplierRecommendation: React.FC<SupplierRecommendationProps> = ({
  categoryId,
  supplierOptions,
  onSelectSupplier,
  guestCount,
  eventType
}) => {
  const getCategoryName = (categoryId: string) => {
    const categoryNames: { [key: string]: string } = {
      buffet: "Salgados",
      doces: "Doces",
      decoracao: "Decoração",
      descartaveis: "Descartáveis"
    };
    return categoryNames[categoryId] || categoryId;
  };

  const handleSelectSupplier = (supplier: SupplierOption) => {
    // Add image_url to supplier object before selecting
    const supplierWithImage = {
      ...supplier,
      image_url: supplier.imageUrl?.split(',')[0]?.trim() || supplier.image
    };
    
    onSelectSupplier(supplierWithImage);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">
          {getCategoryName(categoryId)}
        </h2>
        <p className="text-muted-foreground">
          Escolha o melhor fornecedor para sua festa
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {supplierOptions.map((option, index) => (
          <SupplierCard
            key={index}
            option={option}
            onSelectSupplier={handleSelectSupplier}
            guestCount={guestCount}
          />
        ))}
      </div>
    </div>
  );
};

interface SupplierSummaryProps {
  selectedSuppliers: FinalSelection[];
  totalCost: number;
  budgetAmount: number;
  displayOverBudgetWarning: boolean;
  onAdjustSelection: (categoryIndex: number) => void;
  onContinue: () => void;
  onReset: () => void;
  onCancelSelection?: (index: number) => void;
}

export const SupplierSummary: React.FC<SupplierSummaryProps> = ({
  selectedSuppliers,
  totalCost,
  budgetAmount,
  displayOverBudgetWarning,
  onAdjustSelection,
  onContinue,
  onReset,
  onCancelSelection
}) => {
  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl text-center">
          Resumo da Seleção
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {displayOverBudgetWarning && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
            <p className="text-destructive font-medium">
              Atenção: O valor total excede seu orçamento em {formatCurrency((totalCost - budgetAmount).toString())}
            </p>
          </div>
        )}
        
        <div className="space-y-4">
          {selectedSuppliers.map((selection, index) => (
            <div key={index} className="flex justify-between items-center p-4 border rounded-lg">
              <div>
                <h3 className="font-medium">{selection.supplier.name}</h3>
                <p className="text-sm text-muted-foreground">{selection.categoryId}</p>
              </div>
              <div className="text-right">
                <p className="font-medium">{formatCurrency(selection.supplier.totalPrice.toString())}</p>
                <div className="flex gap-2 mt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onAdjustSelection(index)}
                  >
                    Ajustar
                  </Button>
                  {onCancelSelection && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => onCancelSelection(index)}
                    >
                      Remover
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="border-t pt-4">
          <div className="flex justify-between items-center text-lg font-bold">
            <span>Total:</span>
            <span>{formatCurrency(totalCost.toString())}</span>
          </div>
          <div className="flex justify-between items-center text-sm text-muted-foreground">
            <span>Orçamento:</span>
            <span>{formatCurrency(budgetAmount.toString())}</span>
          </div>
        </div>
        
        <div className="flex gap-4 justify-center">
          <Button variant="outline" onClick={onReset}>
            Resetar
          </Button>
          <Button onClick={onContinue}>
            Continuar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
