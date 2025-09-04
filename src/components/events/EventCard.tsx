
import React from "react";
import { Event } from "@/services/eventService";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { 
  Calendar, 
  Clock, 
  Users, 
  DollarSign, 
  CreditCard,
  CheckCircle,
  XCircle,
  AlertCircle
} from "lucide-react";
import { Card, CardHeader, CardContent, CardFooter, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface EventCardProps {
  event: Event;
  onEventClick: (eventId: string) => void;
}

const EventCard: React.FC<EventCardProps> = React.memo(({ event, onEventClick }) => {
  const formatCurrency = (value: number) => {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  };

  const formatPaymentMethod = (method: string) => {
    switch (method) {
      case "cartao_credito":
        return "Cartão de Crédito";
      case "cartao_debito":
        return "Cartão de Débito";
      case "pix":
        return "PIX";
      case "transferencia":
        return "Transferência";
      case "dinheiro":
        return "Dinheiro";
      case "outro":
        return "Outro";
      default:
        return method;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "programado":
        return <Calendar className="h-5 w-5 text-blue-500" />;
      case "finalizado":
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case "cancelado":
        return <XCircle className="h-5 w-5 text-red-500" />;
      case "atrasado":
        return <AlertCircle className="h-5 w-5 text-amber-500" />;
      default:
        return <Calendar className="h-5 w-5" />;
    }
  };

  const formatStatus = (status: string) => {
    switch (status) {
      case "programado":
        return "Programado";
      case "finalizado":
        return "Finalizado";
      case "cancelado":
        return "Cancelado";
      case "atrasado":
        return "Atrasado";
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "programado":
        return "bg-blue-100 text-blue-800";
      case "finalizado":
        return "bg-green-100 text-green-800";
      case "cancelado":
        return "bg-red-100 text-red-800";
      case "atrasado":
        return "bg-amber-100 text-amber-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Card 
      className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
      onClick={() => onEventClick(event.id)}
    >
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start mb-1">
          <Badge className={getStatusColor(event.status)}>
            {getStatusIcon(event.status)}
            <span className="ml-1">{formatStatus(event.status)}</span>
          </Badge>
          <span className="text-sm text-muted-foreground">
            {event.created_at && format(new Date(event.created_at), "dd/MM/yyyy")}
          </span>
        </div>
        <CardTitle>{event.type_of_event}</CardTitle>
        <CardDescription>{event.event_type}</CardDescription>
      </CardHeader>
      
      <CardContent className="pb-3">
        <div className="space-y-3">
          <div className="flex items-center">
            <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="text-sm">
              {format(new Date(event.event_date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
            </span>
          </div>
          
          <div className="flex items-center">
            <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="text-sm">
              {format(new Date(event.event_date), "HH:mm", { locale: ptBR })}
            </span>
          </div>
          
          <div className="flex items-center">
            <Users className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="text-sm">{event.guest_count} convidados</span>
          </div>
          
          {event.address_location && (
            <div className="flex items-start">
              <span className="text-sm">📍 {event.address_location}</span>
            </div>
          )}
        </div>
        
        {event.suppliers && event.suppliers.length > 0 && (
          <div className="mt-4">
            <Separator className="my-3" />
            <h4 className="text-sm font-medium mb-2">Fornecedores:</h4>
            <div className="space-y-2">
              {event.suppliers.slice(0, 3).map((supplier) => (
                <div key={supplier.id} className="flex justify-between text-sm">
                  <span>{supplier.supplier_name}</span>
                  <span className="font-medium">{formatCurrency(supplier.value)}</span>
                </div>
              ))}
              {event.suppliers.length > 3 && (
                <div className="text-sm text-muted-foreground text-center mt-1">
                  + {event.suppliers.length - 3} fornecedores
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
      
      <CardFooter className="flex justify-between pt-3 pb-4 border-t">
        <div className="flex items-center">
          <DollarSign className="h-4 w-4 mr-1 text-green-600" />
          <span className="font-semibold text-green-600">{formatCurrency(event.total_value)}</span>
        </div>
        <div className="flex items-center">
          <CreditCard className="h-4 w-4 mr-1 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">{formatPaymentMethod(event.payment_method)}</span>
        </div>
      </CardFooter>
    </Card>
  );
});

EventCard.displayName = 'EventCard';

export default EventCard;
