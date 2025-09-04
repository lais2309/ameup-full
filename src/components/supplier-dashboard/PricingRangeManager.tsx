import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  PricingRangeData, 
  validatePriceRange, 
  validatePriceRanges,
  formatPriceRangesForDisplay 
} from "../event-simulator/utils/pricingRangeUtils";

interface PricingRangeManagerProps {
  initialRanges?: PricingRangeData[];
  onSave: (ranges: PricingRangeData[]) => void;
  disabled?: boolean;
}

export const PricingRangeManager: React.FC<PricingRangeManagerProps> = ({
  initialRanges = [],
  onSave,
  disabled = false
}) => {
  const [ranges, setRanges] = useState<PricingRangeData[]>(
    initialRanges.length > 0 ? initialRanges : [
      { minGuests: 1, maxGuests: 10, pricePerPerson: 0 }
    ]
  );
  const [errors, setErrors] = useState<string[]>([]);

  const addRange = () => {
    const lastRange = ranges[ranges.length - 1];
    const newMinGuests = lastRange ? lastRange.maxGuests + 1 : 1;
    
    setRanges([
      ...ranges,
      {
        minGuests: newMinGuests,
        maxGuests: newMinGuests + 10,
        pricePerPerson: 0
      }
    ]);
  };

  const removeRange = (index: number) => {
    if (ranges.length > 1) {
      setRanges(ranges.filter((_, i) => i !== index));
    }
  };

  const updateRange = (index: number, field: keyof PricingRangeData, value: any) => {
    const updatedRanges = ranges.map((range, i) => {
      if (i === index) {
        return { ...range, [field]: value };
      }
      return range;
    });
    setRanges(updatedRanges);
  };

  const validateAndSave = () => {
    const validationErrors: string[] = [];

    // Validar cada faixa individualmente
    ranges.forEach((range, index) => {
      if (!validatePriceRange(range)) {
        validationErrors.push(`Faixa ${index + 1}: dados inválidos`);
      }
    });

    // Validar o conjunto completo
    if (!validatePriceRanges(ranges)) {
      validationErrors.push("Há sobreposições ou gaps entre as faixas");
    }

    setErrors(validationErrors);

    if (validationErrors.length === 0) {
      onSave(ranges);
    }
  };

  const displayRanges = formatPriceRangesForDisplay(ranges);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Faixas de Preços por Convidados
          <Badge variant="secondary">
            {ranges.length} faixa{ranges.length !== 1 ? 's' : ''}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {errors.length > 0 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <ul className="list-disc list-inside">
                {errors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-3">
          {ranges.map((range, index) => (
            <div key={index} className="p-4 border rounded-lg bg-background">
              <div className="flex justify-between items-center mb-3">
                <h4 className="font-medium">Faixa {index + 1}</h4>
                {ranges.length > 1 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeRange(index)}
                    disabled={disabled}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <Label htmlFor={`minGuests-${index}`}>Mín. Convidados</Label>
                  <Input
                    id={`minGuests-${index}`}
                    type="number"
                    min="1"
                    value={range.minGuests}
                    onChange={(e) => updateRange(index, 'minGuests', parseInt(e.target.value) || 0)}
                    disabled={disabled}
                  />
                </div>

                <div>
                  <Label htmlFor={`maxGuests-${index}`}>Máx. Convidados</Label>
                  <Input
                    id={`maxGuests-${index}`}
                    type="number"
                    min="1"
                    value={range.maxGuests}
                    onChange={(e) => updateRange(index, 'maxGuests', parseInt(e.target.value) || 0)}
                    disabled={disabled}
                  />
                </div>

                <div>
                  <Label htmlFor={`pricePerPerson-${index}`}>Preço por Pessoa (R$)</Label>
                  <Input
                    id={`pricePerPerson-${index}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={range.pricePerPerson}
                    onChange={(e) => updateRange(index, 'pricePerPerson', parseFloat(e.target.value) || 0)}
                    disabled={disabled}
                  />
                </div>
              </div>

              {range.basePrice !== undefined && (
                <div className="mt-3">
                  <Label htmlFor={`basePrice-${index}`}>Preço Base (R$)</Label>
                  <Input
                    id={`basePrice-${index}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={range.basePrice || 0}
                    onChange={(e) => updateRange(index, 'basePrice', parseFloat(e.target.value) || 0)}
                    disabled={disabled}
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={addRange}
            disabled={disabled}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Adicionar Faixa
          </Button>

          <Button
            onClick={validateAndSave}
            disabled={disabled}
            className="flex items-center gap-2"
          >
            Salvar Faixas
          </Button>
        </div>

        {displayRanges.length > 0 && (
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <h5 className="font-medium mb-2">Resumo das Faixas:</h5>
            <ul className="text-sm space-y-1">
              {displayRanges.map((range, index) => (
                <li key={index} className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    {index + 1}
                  </Badge>
                  {range}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};