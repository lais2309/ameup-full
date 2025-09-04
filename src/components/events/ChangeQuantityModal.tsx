import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Timer } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface ChangeQuantityModalProps {
  isOpen: boolean;
  onClose: () => void;
  changeType: 'guests' | 'hours';
  currentValue: number;
  supplierName: string;
  eventId: string;
  supplierId: string;
  onConfirm: (newValue: number) => void;
}

const ChangeQuantityModal = ({ 
  isOpen, 
  onClose, 
  changeType, 
  currentValue, 
  supplierName, 
  eventId, 
  supplierId,
  onConfirm 
}: ChangeQuantityModalProps) => {
  const navigate = useNavigate();
  const [newValue, setNewValue] = useState(currentValue);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConfirm = async () => {
    const numericValue = Number(newValue);
    const numericCurrent = Number(currentValue);
    
    if (isNaN(numericValue) || numericValue <= numericCurrent) {
      alert(`O novo valor deve ser maior que o atual (${numericCurrent})`);
      return;
    }

    // Check maximum limit for hours
    if (changeType === 'hours' && numericValue > numericCurrent + 2) {
      alert(`O máximo são 2 horas adicionais (${numericCurrent + 2} horas)`);
      return;
    }

    setIsSubmitting(true);
    
    try {
      console.log('ChangeQuantityModal: Confirming change', { 
        changeType, 
        currentValue: numericCurrent, 
        newValue: numericValue,
        eventId,
        supplierId
      });
      
      // Call onConfirm callback
      onConfirm(numericValue);
      
      // Close modal first
      onClose();
      
      // Then navigate to checkout-changes
      navigate(`/checkout-changes/${eventId}/${supplierId}/${changeType}?newValue=${numericValue}`);
      
    } catch (error) {
      console.error("Error processing change:", error);
      alert("Erro ao processar alteração. Tente novamente.");
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setNewValue(currentValue);
    onClose();
  };

  const isGuests = changeType === 'guests';
  const Icon = isGuests ? Users : Timer;
  const label = isGuests ? 'convidados' : 'horas';
  const title = isGuests ? 'Alterar Número de Convidados' : 'Alterar Tempo de Festa';

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className="w-5 h-5" />
            {title}
          </DialogTitle>
          <DialogDescription>
            Aumente a quantidade de {label} do seu evento. Você será direcionado para o pagamento da diferença.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium">Fornecedor</Label>
            <div className="text-sm text-muted-foreground">{supplierName}</div>
          </div>
          
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              Valor atual: {currentValue} {label}
            </Label>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="newValue" className="text-sm font-medium">
              Novo valor de {label}
            </Label>
            <Input
              id="newValue"
              type="number"
              min={currentValue + 1}
              max={changeType === 'hours' ? currentValue + 2 : undefined}
              value={newValue}
              onChange={(e) => {
                const value = e.target.value;
                if (value === '') {
                  setNewValue(currentValue + 1);
                } else {
                  const numValue = parseInt(value);
                  if (!isNaN(numValue) && numValue > 0) {
                    const maxValue = changeType === 'hours' ? currentValue + 2 : Number.MAX_SAFE_INTEGER;
                    if (numValue <= maxValue) {
                      setNewValue(numValue);
                    }
                  }
                }
              }}
              className="w-full"
            />
            <div className="text-xs text-muted-foreground">
              Mínimo: {currentValue + 1} {label}
              {changeType === 'hours' && ` | Máximo: ${currentValue + 2} ${label}`}
            </div>
          </div>
          
          <div className="p-3 bg-blue-50 rounded-lg">
            <div className="text-sm">
              <strong>Alteração:</strong> +{newValue - currentValue} {label}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Você será direcionado para a tela de pagamento para processar o valor adicional.
            </div>
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirm} 
            disabled={isSubmitting || newValue <= currentValue || (changeType === 'hours' && newValue > currentValue + 2)}
          >
            {isSubmitting ? "Processando..." : "Continuar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ChangeQuantityModal;