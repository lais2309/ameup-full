
import { Event } from "@/services/eventService";
import { Button } from "@/components/ui/button";

interface EventNavigationButtonsProps {
  events: Event[];
  selectedIndex: number;
  onEventSelect: (index: number) => void;
}

const EventNavigationButtons = ({ events, selectedIndex, onEventSelect }: EventNavigationButtonsProps) => {
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString + 'T00:00:00');
      return date.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        timeZone: 'America/Sao_Paulo'
      });
    } catch (e) {
      return dateString;
    }
  };

  if (events.length <= 1) {
    return null;
  }

  return (
    <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
      {events.map((event, index) => (
        <Button
          key={event.id}
          variant={selectedIndex === index ? "default" : "outline"}
          className="flex-shrink-0 text-sm whitespace-nowrap"
          onClick={() => onEventSelect(index)}
        >
          {event.party_name || event.type_of_event} - {formatDate(event.event_date)}
        </Button>
      ))}
    </div>
  );
};

export default EventNavigationButtons;
