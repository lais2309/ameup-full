import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { CreditCard, Plus, AlertTriangle } from "lucide-react";
import { useTaxCheckout } from "@/hooks/useTaxCheckout";
import { TaxIdForm } from "./TaxIdForm";

interface SavedCard {
  id: string;
  last_four_numers: number;
  validate: string;
  holder_name: string;
  flag?: string;
  holder_tax_id?: string;
}

interface SavedCardSelectorProps {
  savedCards: SavedCard[];
  selectedCardId: string | null;
  onSelectCard: (cardId: string | null) => void;
  onUseNewCard: () => void;
  onTaxChange?: (taxRate: number, installmentId: number, cardBrand: string) => void;
  onTaxIdUpdate?: (cardId: string, taxId: string) => void;
}

export const SavedCardSelector: React.FC<SavedCardSelectorProps> = ({
  savedCards,
  selectedCardId,
  onSelectCard,
  onUseNewCard,
  onTaxChange,
  onTaxIdUpdate
}) => {
  const { getInstallmentOptions, getTaxByInstallment, isLoading: taxLoading } = useTaxCheckout();
  const [selectedInstallment, setSelectedInstallment] = useState<string>("1");
  const [showTaxIdForm, setShowTaxIdForm] = useState(false);
  
  // Obter bandeira do cartão salvo na coluna flag
  const getCardBrand = (card: SavedCard): string => {
    if (card.flag) {
      // Converter primeira letra para maiúscula para manter consistência com a interface
      return card.flag.charAt(0).toUpperCase() + card.flag.slice(1);
    }
    // Fallback para "Visa" se não houver bandeira salva
    return "Visa";
  };

  const selectedCard = savedCards.find(card => card.id === selectedCardId);
  const cardBrand = selectedCard ? getCardBrand(selectedCard) : "";
  const installmentOptions = getInstallmentOptions(cardBrand);

  // Verificar se cartão selecionado precisa de tax_id
  useEffect(() => {
    if (selectedCard && !selectedCard.holder_tax_id) {
      setShowTaxIdForm(true);
    } else {
      setShowTaxIdForm(false);
    }
  }, [selectedCard]);

  // Notificar mudanças de taxa quando installment mudar
  useEffect(() => {
    if (selectedCardId && cardBrand && onTaxChange) {
      const taxRate = getTaxByInstallment(parseInt(selectedInstallment), cardBrand);
      onTaxChange(taxRate, parseInt(selectedInstallment), cardBrand);
    }
  }, [selectedCardId, cardBrand, selectedInstallment, onTaxChange, getTaxByInstallment]);

  const handleTaxIdSubmit = (taxData: { taxId: string; documentType: string }) => {
    if (selectedCardId && onTaxIdUpdate) {
      onTaxIdUpdate(selectedCardId, taxData.taxId);
      setShowTaxIdForm(false);
    }
  };
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">Cartões Salvos</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={onUseNewCard}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Novo Cartão
            </Button>
          </div>

          <div className="grid gap-3">
            {savedCards.map((card) => (
              <div
                key={card.id}
                className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                  selectedCardId === card.id
                    ? "border-orange-500 bg-orange-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                onClick={() => onSelectCard(card.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-5 h-5 text-gray-500" />
                    <div>
                      <p className="font-medium">
                        **** **** **** {card.last_four_numers.toString().padStart(4, '0')}
                      </p>
                      <p className="text-sm text-gray-600">
                        {card.holder_name} • Válido até {card.validate}
                      </p>
                      {!card.holder_tax_id && (
                        <div className="flex items-center gap-1 mt-1">
                          <AlertTriangle className="w-3 h-3 text-amber-500" />
                          <span className="text-xs text-amber-600">CPF/CNPJ necessário</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className={`w-4 h-4 rounded-full border-2 ${
                    selectedCardId === card.id
                      ? "border-orange-500 bg-orange-500"
                      : "border-gray-300"
                  }`}>
                    {selectedCardId === card.id && (
                      <div className="w-2 h-2 bg-white rounded-full mx-auto mt-0.5" />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Tax ID Form para cartões sem holder_tax_id */}
          {showTaxIdForm && selectedCardId && (
            <div className="mt-4">
              <TaxIdForm 
                onSubmit={handleTaxIdSubmit}
                isLoading={false}
              />
            </div>
          )}

          {/* Combo de parcelamento quando cartão está selecionado e tem tax_id */}
          {selectedCardId && !showTaxIdForm && (
            <div className="space-y-2">
              <Label>Parcelamento</Label>
              <Select 
                value={selectedInstallment} 
                onValueChange={setSelectedInstallment}
                disabled={taxLoading || !cardBrand}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o parcelamento" />
                </SelectTrigger>
                <SelectContent>
                  {installmentOptions.map((option) => (
                    <SelectItem key={option.id} value={option.id.toString()}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
                Cartão selecionado: **** **** **** {selectedCard?.last_four_numers.toString().padStart(4, '0')}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};