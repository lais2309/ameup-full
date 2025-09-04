
import React from "react";
import { EventData } from "../types";
import { Calendar, PartyPopper, MapPin, DollarSign, Users } from "lucide-react";
import { formatCurrency, getEventTypeName } from "../utils/formatters";

interface EventDetailsProps {
  eventData: EventData;
}

export const EventDetails = ({ eventData }: EventDetailsProps) => {
  return (
    <div className="bg-accent/30 p-4 rounded-lg">
      <h4 className="font-medium text-lg mb-4">Detalhes do Evento</h4>
      
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <PartyPopper className="h-5 w-5 text-primary" />
            <span className="text-muted-foreground">Tipo de evento:</span>
          </div>
          <span className="font-medium">{getEventTypeName(eventData.eventType)}</span>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <span className="text-muted-foreground">Convidados:</span>
          </div>
          <span className="font-medium">{eventData.guests} pessoas</span>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            <span className="text-muted-foreground">Localização:</span>
          </div>
          <span className="font-medium">{eventData.location.city}, {eventData.location.state}</span>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            <span className="text-muted-foreground">Orçamento:</span>
          </div>
          <span className="font-medium">{formatCurrency(eventData.budget)}</span>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <span className="text-muted-foreground">Data:</span>
          </div>
          <span className="font-medium">{new Date(eventData.date).toLocaleDateString('pt-BR')}</span>
        </div>
      </div>
    </div>
  );
};
