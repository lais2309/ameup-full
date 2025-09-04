
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Calendar, Clock, Package, Users, X } from "lucide-react";
import { updateSupplierAvailability } from "@/services/supplierService";

interface StoreHours {
  dayOfWeek: string;
  day: string;
  open: string;
  close: string;
  isOpen: boolean;
}

interface AvailableDateWithLimit {
  date: string;
  orderLimit: number;
}

interface AdministrationTabProps {
  initialStoreHours: StoreHours[];
  initialOrderLimit: number;
  initialStoreStatus: 'open' | 'closed' | 'busy';
  initialAvailableDates: string[];
  initialPartyDuration: number;
  supplierEmail: string;
}

export const AdministrationTab = ({ 
  initialStoreHours, 
  initialOrderLimit, 
  initialStoreStatus, 
  initialAvailableDates, 
  initialPartyDuration,
  supplierEmail 
}: AdministrationTabProps) => {
  const [storeHours, setStoreHours] = useState<StoreHours[]>(initialStoreHours || []);
  const [storeStatus, setStoreStatus] = useState(initialStoreStatus);
  const [partyDuration, setPartyDuration] = useState(initialPartyDuration);
  const [newDate, setNewDate] = useState("");
  const [newDateLimit, setNewDateLimit] = useState(initialOrderLimit);
  
  // Convert initial dates to new format with limits
  const [availableDatesWithLimits, setAvailableDatesWithLimits] = useState<AvailableDateWithLimit[]>(
    (initialAvailableDates || []).map(date => ({ date, orderLimit: initialOrderLimit }))
  );

  const updateStoreHours = (index: number, field: keyof StoreHours, value: string | boolean) => {
    const updatedHours = [...storeHours];
    updatedHours[index] = { ...updatedHours[index], [field]: value };
    setStoreHours(updatedHours);
  };

  const saveStoreSettings = async () => {
    try {
      const availability = {
        storeHours,
        storeStatus,
        availableDates: availableDatesWithLimits.map(item => item.date),
        partyDuration
      };
      
      await updateSupplierAvailability(supplierEmail, availability);
      toast.success("Configurações da loja atualizadas com sucesso!");
    } catch (error) {
      console.error("Error updating store settings:", error);
      toast.error("Erro ao atualizar configurações");
    }
  };

  const addAvailableDate = () => {
    if (newDate && !availableDatesWithLimits.some(item => item.date === newDate)) {
      setAvailableDatesWithLimits([...availableDatesWithLimits, { date: newDate, orderLimit: newDateLimit }]);
      setNewDate("");
      setNewDateLimit(initialOrderLimit);
      toast.success("Data adicionada à disponibilidade");
    }
  };

  const removeAvailableDate = (dateToRemove: string) => {
    setAvailableDatesWithLimits(availableDatesWithLimits.filter(item => item.date !== dateToRemove));
    toast.success("Data removida da disponibilidade");
  };

  const updateDateLimit = (date: string, newLimit: number) => {
    setAvailableDatesWithLimits(prev => 
      prev.map(item => 
        item.date === date ? { ...item, orderLimit: newLimit } : item
      )
    );
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('pt-BR').format(date);
    } catch (e) {
      return dateString;
    }
  };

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
              <Select value={storeStatus} onValueChange={(value: 'open' | 'closed' | 'busy') => setStoreStatus(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Aberta</SelectItem>
                  <SelectItem value="busy">Ocupada</SelectItem>
                  <SelectItem value="closed">Fechada</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Duração Padrão da Festa (horas)</Label>
              <Input
                type="number"
                min="1"
                max="24"
                value={partyDuration}
                onChange={(e) => setPartyDuration(parseInt(e.target.value) || 4)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Available Dates with Individual Limits */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Datas Disponíveis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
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
                <Label>Limite de Pedidos</Label>
                <Input
                  type="number"
                  min="1"
                  max="50"
                  value={newDateLimit}
                  onChange={(e) => setNewDateLimit(parseInt(e.target.value) || 1)}
                />
              </div>
            </div>
            <Button onClick={addAvailableDate} disabled={!newDate} className="w-full">
              Adicionar Data
            </Button>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {availableDatesWithLimits.map((dateItem, index) => (
                <div key={index} className="flex items-center justify-between gap-2 p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <div className="font-medium">{formatDate(dateItem.date)}</div>
                    <div className="text-sm text-gray-600">
                      Máximo: {dateItem.orderLimit} {dateItem.orderLimit === 1 ? 'pedido' : 'pedidos'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="1"
                      max="50"
                      value={dateItem.orderLimit}
                      onChange={(e) => updateDateLimit(dateItem.date, parseInt(e.target.value) || 1)}
                      className="w-16 h-8 text-sm"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => removeAvailableDate(dateItem.date)}
                      className="h-8 w-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {availableDatesWithLimits.length === 0 && (
                <p className="text-center text-gray-500 py-4">
                  Nenhuma data disponível cadastrada
                </p>
              )}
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
            {storeHours.map((hours, index) => (
              <div key={hours.dayOfWeek} className="flex items-center gap-4 p-4 border rounded-lg">
                <div className="w-24">
                  <Label className="font-medium">{hours.day}</Label>
                </div>
                
                <div className="flex items-center gap-2">
                  <Switch
                    checked={hours.isOpen}
                    onCheckedChange={(checked) => updateStoreHours(index, 'isOpen', checked)}
                  />
                  <span className="text-sm text-gray-600">
                    {hours.isOpen ? 'Aberto' : 'Fechado'}
                  </span>
                </div>

                {hours.isOpen && (
                  <>
                    <div className="flex items-center gap-2">
                      <Label className="text-sm">Abre:</Label>
                      <Input
                        type="time"
                        value={hours.open}
                        onChange={(e) => updateStoreHours(index, 'open', e.target.value)}
                        className="w-32"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <Label className="text-sm">Fecha:</Label>
                      <Input
                        type="time"
                        value={hours.close}
                        onChange={(e) => updateStoreHours(index, 'close', e.target.value)}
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
        <Button onClick={saveStoreSettings} className="bg-primary text-white hover:bg-primary/80">
          Salvar Configurações
        </Button>
      </div>
    </div>
  );
};
