
import { Event } from "@/services/eventService";
import EventCard from "./EventCard";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface EventListProps {
  events: Event[];
  isLoading: boolean;
  demoMode: boolean;
  onEventClick: (eventId: string) => void;
}

const EventList = ({ events, isLoading, demoMode, onEventClick }: EventListProps) => {
  const navigate = useNavigate();
  
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="bg-muted/30 h-32 rounded-t-xl"></div>
            <div className="pt-6 bg-card p-6 rounded-b-xl border">
              <div className="h-4 bg-muted rounded w-3/4 mb-4"></div>
              <div className="h-4 bg-muted rounded w-1/2 mb-4"></div>
              <div className="h-4 bg-muted rounded w-5/6"></div>
              <div className="mt-6 h-16 bg-muted/20 rounded-b"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }
  
  if (events.length === 0) {
    return (
      <div className="text-center py-16">
        <h3 className="text-xl font-semibold mb-2">Nenhum evento encontrado</h3>
        <p className="text-muted-foreground mb-6">
          {demoMode 
            ? "Os eventos de demonstração não puderam ser carregados." 
            : "Você ainda não possui eventos cadastrados."}
        </p>
        <Button onClick={() => navigate("/simulador")}>
          {demoMode ? "Simular um evento" : "Criar meu primeiro evento"}
        </Button>
      </div>
    );
  }
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {events.map((event) => (
        <EventCard 
          key={event.id} 
          event={event} 
          onEventClick={onEventClick}
        />
      ))}
    </div>
  );
};

export default EventList;
