
import { useState } from 'react';
import { Calendar, CalendarDays, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDeliveryManagement } from '@/hooks/useDeliveryManagement';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface DeliveryDateManagerProps {
  eventId: string;
  supplierId: string;
  currentDeliveryDate?: string;
  onDateUpdated?: () => void;
}

const DeliveryDateManager = ({ 
  eventId, 
  supplierId, 
  currentDeliveryDate,
  onDateUpdated 
}: DeliveryDateManagerProps) => {
  const { updateSupplierDeliveryDate, isLoading } = useDeliveryManagement(eventId);
  const [selectedDate, setSelectedDate] = useState(currentDeliveryDate || '');

  const handleUpdateDate = async () => {
    if (!selectedDate) {
      return;
    }

    const success = await updateSupplierDeliveryDate(supplierId, selectedDate);
    if (success && onDateUpdated) {
      onDateUpdated();
    }
  };

  const formatDisplayDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
    } catch {
      return dateStr;
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <CalendarDays className="h-5 w-5" />
          Data de Entrega
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {currentDeliveryDate && (
          <div className="p-3 bg-blue-50 rounded-lg">
            <div className="flex items-center gap-2 text-sm text-blue-700">
              <Clock className="h-4 w-4" />
              <span>Data atual: {formatDisplayDate(currentDeliveryDate)}</span>
            </div>
          </div>
        )}
        
        <div className="space-y-2">
          <Label htmlFor="delivery-date">Nova data de entrega</Label>
          <Input
            id="delivery-date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
          />
        </div>

        <Button 
          onClick={handleUpdateDate}
          disabled={isLoading || !selectedDate}
          className="w-full"
        >
          {isLoading ? (
            <>
              <Clock className="mr-2 h-4 w-4 animate-spin" />
              Atualizando...
            </>
          ) : (
            <>
              <Calendar className="mr-2 h-4 w-4" />
              Atualizar Data
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default DeliveryDateManager;
