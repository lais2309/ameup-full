import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Trash2, Users, Calculator, AlertTriangle, CheckCircle, Wand2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface PriceRange {
  minGuests: number;
  maxGuests: number;
  pricePerPerson: number;
  basePrice?: number;
}

interface PriceRangeManagerProps {
  priceRanges: PriceRange[];
  onPriceRangesChange: (ranges: PriceRange[]) => void;
}

const PriceRangeManager = ({ priceRanges, onPriceRangesChange }: PriceRangeManagerProps) => {
  const [testGuests, setTestGuests] = useState<number>(20);

  const addPriceRange = () => {
    const lastRange = priceRanges[priceRanges.length - 1];
    const newMinGuests = lastRange ? lastRange.maxGuests + 1 : 1;
    const newRange = { 
      minGuests: newMinGuests, 
      maxGuests: newMinGuests + 9, 
      pricePerPerson: 0 
    };
    onPriceRangesChange([...priceRanges, newRange]);
  };

  const updatePriceRange = (index: number, field: keyof PriceRange, value: number) => {
    const updated = [...priceRanges];
    updated[index] = { ...updated[index], [field]: value };
    onPriceRangesChange(updated);
  };

  const removePriceRange = (index: number) => {
    onPriceRangesChange(priceRanges.filter((_, i) => i !== index));
  };

  const applyTemplate = (template: string) => {
    let newRanges: PriceRange[] = [];
    
    switch (template) {
      case 'small':
        newRanges = [
          { minGuests: 1, maxGuests: 10, pricePerPerson: 50 },
          { minGuests: 11, maxGuests: 20, pricePerPerson: 45 },
          { minGuests: 21, maxGuests: 30, pricePerPerson: 40 }
        ];
        break;
      case 'medium':
        newRanges = [
          { minGuests: 1, maxGuests: 20, pricePerPerson: 45 },
          { minGuests: 21, maxGuests: 50, pricePerPerson: 40 },
          { minGuests: 51, maxGuests: 80, pricePerPerson: 35 },
          { minGuests: 81, maxGuests: 120, pricePerPerson: 30 }
        ];
        break;
      case 'large':
        newRanges = [
          { minGuests: 1, maxGuests: 30, pricePerPerson: 40 },
          { minGuests: 31, maxGuests: 80, pricePerPerson: 35 },
          { minGuests: 81, maxGuests: 150, pricePerPerson: 30 },
          { minGuests: 151, maxGuests: 250, pricePerPerson: 25 },
          { minGuests: 251, maxGuests: 500, pricePerPerson: 20 }
        ];
        break;
    }
    
    onPriceRangesChange(newRanges);
  };

  const validateRanges = () => {
    const issues: string[] = [];
    const sortedRanges = [...priceRanges].sort((a, b) => a.minGuests - b.minGuests);
    
    for (let i = 0; i < sortedRanges.length; i++) {
      const range = sortedRanges[i];
      
      // Verificar se min <= max
      if (range.minGuests > range.maxGuests) {
        issues.push(`Range ${i + 1}: Min pessoas deve ser menor que max pessoas`);
      }
      
      // Verificar se preço é válido
      if (range.pricePerPerson <= 0) {
        issues.push(`Range ${i + 1}: Preço por pessoa deve ser maior que zero`);
      }
      
      // Verificar gaps entre ranges
      if (i > 0) {
        const prevRange = sortedRanges[i - 1];
        if (prevRange.maxGuests + 1 < range.minGuests) {
          issues.push(`Gap entre ranges: ${prevRange.maxGuests + 1}-${range.minGuests - 1} pessoas não têm preço definido`);
        }
        
        // Verificar sobreposições
        if (prevRange.maxGuests >= range.minGuests) {
          issues.push(`Sobreposição entre ranges ${i} e ${i + 1}`);
        }
      }
    }
    
    return issues;
  };

  const calculateTestPrice = () => {
    const matchingRange = priceRanges.find(
      range => testGuests >= range.minGuests && testGuests <= range.maxGuests
    );
    
    if (matchingRange) {
      const basePrice = matchingRange.basePrice || 0;
      const totalPrice = basePrice + (matchingRange.pricePerPerson * testGuests);
      return { matchingRange, totalPrice };
    }
    
    return null;
  };

  const validationIssues = validateRanges();
  const isValid = validationIssues.length === 0;
  const testResult = calculateTestPrice();

  return (
    <div className="space-y-6">
      {/* Header com templates */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <Label className="text-base font-medium">Configurar Ranges de Preços</Label>
          <p className="text-sm text-muted-foreground mt-1">
            Defina preços diferentes baseados na quantidade de convidados
          </p>
        </div>
        
        <div className="flex gap-2 items-center">
          <Select onValueChange={applyTemplate}>
            <SelectTrigger className="w-48">
              <Wand2 className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Aplicar template" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="small">Eventos Pequenos (1-30)</SelectItem>
              <SelectItem value="medium">Eventos Médios (1-120)</SelectItem>
              <SelectItem value="large">Eventos Grandes (1-500)</SelectItem>
            </SelectContent>
          </Select>
          
          <Button type="button" onClick={addPriceRange} size="sm">
            <Plus className="h-4 w-4 mr-1" />
            Adicionar Range
          </Button>
        </div>
      </div>

      {/* Validação */}
      {validationIssues.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <div className="font-medium mb-2">Problemas encontrados:</div>
            <ul className="text-sm space-y-1">
              {validationIssues.map((issue, i) => (
                <li key={i}>• {issue}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {isValid && priceRanges.length > 0 && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            Configuração válida! {priceRanges.length} range(s) configurado(s).
          </AlertDescription>
        </Alert>
      )}

      {/* Ranges */}
      <div className="grid gap-4">
        {priceRanges
          .map((range, index) => ({ ...range, originalIndex: index }))
          .sort((a, b) => a.minGuests - b.minGuests)
          .map((range, sortedIndex) => {
            const isOverlapping = priceRanges.some((otherRange, otherIndex) => 
              otherIndex !== range.originalIndex &&
              ((range.minGuests >= otherRange.minGuests && range.minGuests <= otherRange.maxGuests) ||
               (range.maxGuests >= otherRange.minGuests && range.maxGuests <= otherRange.maxGuests))
            );

            return (
              <Card key={range.originalIndex} className={`${isOverlapping ? 'border-destructive' : ''}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Range #{sortedIndex + 1}</Badge>
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">
                        {range.minGuests} - {range.maxGuests} pessoas
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => removePriceRange(range.originalIndex)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <Label className="text-xs font-medium">Mín. Pessoas</Label>
                      <Input
                        type="number"
                        value={range.minGuests}
                        onChange={(e) => updatePriceRange(range.originalIndex, 'minGuests', parseInt(e.target.value) || 0)}
                        min={1}
                        className={isOverlapping ? 'border-destructive' : ''}
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-medium">Máx. Pessoas</Label>
                      <Input
                        type="number"
                        value={range.maxGuests}
                        onChange={(e) => updatePriceRange(range.originalIndex, 'maxGuests', parseInt(e.target.value) || 0)}
                        min={range.minGuests}
                        className={isOverlapping ? 'border-destructive' : ''}
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-medium">Preço/Pessoa (R$)</Label>
                      <Input
                        type="number"
                        value={range.pricePerPerson}
                        onChange={(e) => updatePriceRange(range.originalIndex, 'pricePerPerson', parseFloat(e.target.value) || 0)}
                        step="0.01"
                        min={0}
                      />
                    </div>
                  </div>
                  
                  {/* Preview do preço para esse range */}
                  <div className="bg-muted/50 p-3 rounded-lg">
                    <div className="text-sm space-y-1">
                      <div className="flex justify-between">
                        <span>Exemplo (média {Math.floor((range.minGuests + range.maxGuests) / 2)} pessoas):</span>
                        <span className="font-medium">
                          R$ {(range.pricePerPerson * Math.floor((range.minGuests + range.maxGuests) / 2)).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Custo por pessoa:</span>
                        <span>R$ {range.pricePerPerson.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
      </div>

      {/* Calculadora de teste */}
      {priceRanges.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Calculator className="h-4 w-4" />
              Teste de Preço
            </CardTitle>
            <CardDescription>
              Teste como o preço será calculado para diferentes quantidades de convidados
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <Label htmlFor="test-guests">Número de Convidados</Label>
                <Input
                  id="test-guests"
                  type="number"
                  value={testGuests}
                  onChange={(e) => setTestGuests(parseInt(e.target.value) || 0)}
                  min={1}
                />
              </div>
              <div className="flex-1">
                <Label>Resultado</Label>
                <div className="h-10 px-3 flex items-center bg-muted rounded-md">
                  {testResult ? (
                    <span className="font-medium text-primary">
                      R$ {testResult.totalPrice.toFixed(2)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      Não há range definido para {testGuests} pessoas
                    </span>
                  )}
                </div>
              </div>
            </div>
            
            {testResult && (
              <div className="bg-primary/10 border border-primary/20 p-3 rounded-lg">
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span>Range aplicado:</span>
                    <span>{testResult.matchingRange.minGuests} - {testResult.matchingRange.maxGuests} pessoas</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Preço por pessoa:</span>
                    <span>R$ {testResult.matchingRange.pricePerPerson.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span>Total ({testGuests} pessoas):</span>
                    <span>R$ {testResult.totalPrice.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {priceRanges.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <Calculator className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p className="font-medium">Nenhum range configurado</p>
          <p className="text-sm">Adicione ranges de preços ou use um template para começar</p>
        </div>
      )}
    </div>
  );
};

export default PriceRangeManager;