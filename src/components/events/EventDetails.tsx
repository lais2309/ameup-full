
import { Event } from "@/services/eventService";
import { format } from "date-fns";
import { CalendarCheck, CalendarIcon, MapPin, Users, DollarSign } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatPaymentMethod } from "./utils";

interface EventDetailsProps {
  event: Event;
}

const EventDetails = ({ event }: EventDetailsProps) => {
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('pt-BR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(date);
    } catch (e) {
      return dateString;
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Detalhes do Evento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <CalendarCheck className="h-5 w-5 text-muted-foreground" />
            <span className="text-muted-foreground">Tipo de evento:</span>
            <span className="font-medium">{event.event_type}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-muted-foreground" />
            <span className="text-muted-foreground">Data:</span>
            <span className="font-medium">{formatDate(event.event_date)}</span>
          </div>
          
          {event.address_location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-muted-foreground" />
              <span className="text-muted-foreground">Local:</span>
              <span className="font-medium">{event.address_location}</span>
            </div>
          )}
          
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-muted-foreground" />
            <span className="text-muted-foreground">Convidados:</span>
            <span className="font-medium">{event.guest_count} pessoas</span>
          </div>
          
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-muted-foreground" />
            <span className="text-muted-foreground">Valor total:</span>
            <span className="font-medium">{formatCurrency(event.total_value)}</span>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Pagamento e Observações</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Forma de pagamento:</span>
            <span className="font-medium capitalize">
              {formatPaymentMethod(event.payment_method)}
            </span>
          </div>
          
          {event.additional_details && (
            <div className="space-y-1">
              <span className="text-muted-foreground">Observações:</span>
              <p className="bg-gray-50 p-3 rounded-md text-sm">{event.additional_details}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default EventDetails;
