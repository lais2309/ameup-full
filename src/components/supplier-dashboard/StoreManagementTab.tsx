import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Calendar, Clock, Package, X, Loader2 } from "lucide-react";
import { useStoreManagement } from "@/hooks/useStoreManagement";

// Este componente agora usa dados reais do Supabase
export const StoreManagementTab = () => {

  const {
    storeStatus,
    availableEvents,
    specificDatesLimits,
    openingHours,
    isLoading,
    error,
    updateStoreStatus,
    updateAvailableEvents,
    addSpecificDate,
    removeSpecificDate,
    updateSpecificDateLimit,
    updateOpeningHours,
    saveSettings
  } = useStoreManagement();

  const [newDate, setNewDate] = useState("");
  const [newDateLimit, setNewDateLimit] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  const updateHour = (index: number, field: string, value: string | boolean) => {
    const updatedHours = [...openingHours];
    updatedHours[index] = { ...updatedHours[index], [field]: value };
    updateOpeningHours(updatedHours);
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    await saveSettings();
    setIsSaving(false);
  };

  const addAvailableDate = () => {
    if (newDate && !specificDatesLimits.some(item => item.date === newDate)) {
      addSpecificDate(newDate, newDateLimit);
      setNewDate("");
      setNewDateLimit(0);
      toast.success("Data adicionada à disponibilidade");
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('pt-BR').format(date);
    } catch (e) {
      return dateString;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Carregando configurações...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center p-8 text-destructive">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Store Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Status da Loja
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Status Atual</Label>
              <div className="flex items-center gap-4 p-4 border rounded-lg">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={storeStatus === 'aberta'}
                    onCheckedChange={(checked) => updateStoreStatus(checked ? 'aberta' : 'fechada')}
                  />
                  <div className="flex items-center gap-2">
                    <div 
                      className={`w-3 h-3 rounded-full ${
                        storeStatus === 'aberta' ? 'bg-green-500' : 'bg-red-500'
                      }`}
                    />
                    <span className={`text-sm font-medium ${
                      storeStatus === 'aberta' ? 'text-green-700' : 'text-red-700'
                    }`}>
                      {storeStatus === 'aberta' ? 'Aberta' : 'Fechada'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Available Events Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Gestão de Disponibilidade
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Número padrão de eventos */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4" />
                <Label className="text-base font-medium">Número padrão de eventos</Label>
              </div>
              <div className="space-y-2">
                <Input
                  type="number"
                  min="0"
                  max="50"
                  value={availableEvents}
                  onChange={(e) => updateAvailableEvents(parseInt(e.target.value) || 0)}
                />
                <p className="text-sm text-muted-foreground">
                  Número padrão de eventos que você consegue atender por período. 
                  <span className="font-medium text-amber-600"> 0 = Temporariamente indisponível</span>
                </p>
              </div>
            </div>

            {/* Separador */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">E</span>
              </div>
            </div>

            {/* Datas específicas */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <Label className="text-base font-medium">Datas específicas</Label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label>Nova Data</Label>
                  <Input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Limite de Eventos</Label>
                  <Input
                    type="number"
                    min="0"
                    max="50"
                    value={newDateLimit}
                    onChange={(e) => setNewDateLimit(parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
              <Button onClick={addAvailableDate} disabled={!newDate} className="w-full">
                Adicionar Data
              </Button>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {specificDatesLimits.map((dateItem, index) => (
                  <div key={index} className="flex items-center justify-between gap-2 p-3 bg-muted rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium">{formatDate(dateItem.date)}</div>
                      <div className="text-sm text-muted-foreground">
                        Máximo: {dateItem.available_events} {dateItem.available_events === 1 ? 'evento' : 'eventos'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="0"
                        max="50"
                        value={dateItem.available_events}
                        onChange={(e) => updateSpecificDateLimit(dateItem.date, parseInt(e.target.value) || 0)}
                        className="w-16 h-8 text-sm"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeSpecificDate(dateItem.date)}
                        className="h-8 w-8 p-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                {specificDatesLimits.length === 0 && (
                  <p className="text-center text-muted-foreground py-4">
                    Nenhuma data específica cadastrada
                  </p>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Configure limites específicos para datas especiais. Estas configurações funcionam junto com o número padrão de eventos.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Store Hours */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Horários de Funcionamento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {openingHours.map((hours, index) => (
              <div key={hours.dia} className="flex items-center gap-4 p-4 border rounded-lg">
                <div className="w-24">
                  <Label className="font-medium">{hours.dia}</Label>
                </div>
                
                <div className="flex items-center gap-2">
                  <Switch
                    checked={hours.isOpen}
                    onCheckedChange={(checked) => updateHour(index, 'isOpen', checked)}
                  />
                  <span className="text-sm text-muted-foreground">
                    {hours.isOpen ? 'Aberto' : 'Fechado'}
                  </span>
                </div>

                {hours.isOpen && (
                  <>
                    <div className="flex items-center gap-2">
                      <Label className="text-sm">Abre:</Label>
                      <Input
                        type="time"
                        value={hours.abertura || ''}
                        onChange={(e) => updateHour(index, 'abertura', e.target.value)}
                        className="w-32"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <Label className="text-sm">Fecha:</Label>
                      <Input
                        type="time"
                        value={hours.fechamento || ''}
                        onChange={(e) => updateHour(index, 'fechamento', e.target.value)}
                        className="w-32"
                      />
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button 
          onClick={handleSaveSettings} 
          disabled={isSaving}
          className="bg-primary text-primary-foreground hover:bg-primary/90"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Salvando...
            </>
          ) : (
            'Salvar Configurações'
          )}
        </Button>
      </div>
    </div>
  );
};