import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Edit2, Save, X, Percent } from 'lucide-react';
import { useTaxManagement } from '@/hooks/useTaxManagement';
import { Badge } from '@/components/ui/badge';

const TaxManagement = () => {
  const {
    taxData,
    isLoading,
    error,
    editingRows,
    isUpdating,
    startEditing,
    cancelEditing,
    updateTempValue,
    saveTaxRecord,
    getCurrentValue,
    validateTaxValue,
    // Platform tax management
    platformTaxValue,
    isEditingPlatformTax,
    isUpdatingPlatformTax,
    platformTaxTempValue,
    setPlatformTaxTempValue,
    startEditingPlatformTax,
    cancelEditingPlatformTax,
    updatePlatformTax
  } = useTaxManagement();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-64">
          <div className="flex items-center space-x-2">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span>Carregando dados de taxas...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-center text-destructive">
            <p className="font-medium">Erro ao carregar dados</p>
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const formatPercentage = (value: number) => `${value}%`;

  const TaxInput = ({ 
    id, 
    field, 
    value, 
    placeholder 
  }: { 
    id: number; 
    field: string; 
    value: number; 
    placeholder: string;
  }) => {
    const currentValue = getCurrentValue(id, field, value);
    const isValid = validateTaxValue(currentValue);

    return (
      <div className="relative">
        <Input
          type="number"
          min="0"
          max="100"
          step="0.01"
          value={currentValue}
          onChange={(e) => updateTempValue(id, field, parseFloat(e.target.value) || 0)}
          placeholder={placeholder}
          className={`pr-8 ${!isValid ? 'border-destructive' : ''}`}
        />
        <Percent className="absolute right-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Platform Tax Management */}
      <Card>
        <CardHeader>
          <CardTitle>Taxa da Plataforma</CardTitle>
          <CardDescription>
            Configure a taxa da plataforma aplicada aos pagamentos PIX e parcelamentos de 1-3x.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <div className="flex-1 max-w-xs">
              {isEditingPlatformTax ? (
                <div className="relative">
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={platformTaxTempValue}
                    onChange={(e) => setPlatformTaxTempValue(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className={`pr-8 ${!validateTaxValue(platformTaxTempValue) ? 'border-destructive' : ''}`}
                  />
                  <Percent className="absolute right-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                </div>
              ) : (
                <div className="flex items-center h-10 px-3 py-2 border rounded-md bg-muted">
                  <span className="font-mono">{formatPercentage(platformTaxValue)}</span>
                </div>
              )}
            </div>
            
            <div className="flex items-center space-x-2">
              {isEditingPlatformTax ? (
                <>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={updatePlatformTax}
                    disabled={isUpdatingPlatformTax || !validateTaxValue(platformTaxTempValue)}
                  >
                    {isUpdatingPlatformTax ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Salvar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={cancelEditingPlatformTax}
                    disabled={isUpdatingPlatformTax}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancelar
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={startEditingPlatformTax}
                >
                  <Edit2 className="h-4 w-4 mr-2" />
                  Editar
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tax Management Table */}
      <Card>
        <CardHeader>
          <CardTitle>Taxas por Bandeira e Parcelamento</CardTitle>
          <CardDescription>
            Configure as taxas por forma de pagamento e bandeira de cartão. 
            Clique no botão editar para modificar os valores.
          </CardDescription>
        </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">ID</TableHead>
                <TableHead>Forma de Pagamento</TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span>Visa</span>
                    <Percent className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span>Master</span>
                    <Percent className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span>Elo</span>
                    <Percent className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span>Hiper</span>
                    <Percent className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span>Others</span>
                    <Percent className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead className="w-32 text-center">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {taxData.map((tax) => {
                const isEditing = tax.isEditing;
                const isRowUpdating = isUpdating.has(tax.id);

                return (
                  <TableRow key={tax.id} className={isEditing ? 'bg-muted/50' : ''}>
                    <TableCell className="font-medium">
                      <Badge variant="outline">{tax.id}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {tax.payment_form}
                    </TableCell>
                    <TableCell className="text-center">
                      {isEditing ? (
                        <TaxInput
                          id={tax.id}
                          field="visa"
                          value={tax.visa}
                          placeholder="0.00"
                        />
                      ) : (
                        <span className="font-mono">{formatPercentage(tax.visa)}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {isEditing ? (
                        <TaxInput
                          id={tax.id}
                          field="master"
                          value={tax.master}
                          placeholder="0.00"
                        />
                      ) : (
                        <span className="font-mono">{formatPercentage(tax.master)}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {isEditing ? (
                        <TaxInput
                          id={tax.id}
                          field="elo"
                          value={tax.elo}
                          placeholder="0.00"
                        />
                      ) : (
                        <span className="font-mono">{formatPercentage(tax.elo)}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {isEditing ? (
                        <TaxInput
                          id={tax.id}
                          field="hiper"
                          value={tax.hiper}
                          placeholder="0.00"
                        />
                      ) : (
                        <span className="font-mono">{formatPercentage(tax.hiper)}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {isEditing ? (
                        <TaxInput
                          id={tax.id}
                          field="others"
                          value={tax.others}
                          placeholder="0.00"
                        />
                      ) : (
                        <span className="font-mono">{formatPercentage(tax.others)}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        {isEditing ? (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => saveTaxRecord(tax.id)}
                              disabled={isRowUpdating}
                              className="h-8 w-8 p-0"
                            >
                              {isRowUpdating ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Save className="h-4 w-4" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => cancelEditing(tax.id)}
                              disabled={isRowUpdating}
                              className="h-8 w-8 p-0"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => startEditing(tax.id, tax)}
                            className="h-8 w-8 p-0"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        
        <div className="mt-4 text-sm text-muted-foreground">
          <p>
            <strong>Nota:</strong> As taxas devem ser inseridas como valores percentuais (0-100%). 
            PIX e pagamentos de 1-3x usam a taxa da plataforma, 
            pagamentos 4x+ usam as taxas específicas por bandeira.
          </p>
        </div>
      </CardContent>
      </Card>
    </div>
  );
};

export default TaxManagement;