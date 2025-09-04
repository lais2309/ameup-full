
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, DollarSign, Calendar, MapPin, Filter } from "lucide-react";
import { getCategoryName } from "@/components/event-simulator/utils/formatters";

interface EventFiltersDisplayProps {
  selectedCategories: string[];
  guests: string;
  budget: string;
  date: Date;
  cep: string;
  onEditClick: () => void;
}

const EventFiltersDisplay = ({
  selectedCategories,
  guests,
  budget,
  date,
  cep,
  onEditClick
}: EventFiltersDisplayProps) => {
  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Resultados da sua busca</h1>
        <Button variant="outline" onClick={onEditClick} className="flex items-center gap-2">
          <Filter className="h-4 w-4" />
          Filtros
        </Button>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          <span>{guests} convidados</span>
        </div>
        <div className="flex items-center gap-2">
          <DollarSign className="h-4 w-4 text-primary" />
          <span>R$ {parseInt(budget).toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-primary" />
          <span>{format(date, "dd/MM/yyyy", { locale: ptBR })}</span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" />
          <span>CEP: {cep}</span>
        </div>
      </div>
      
      <div className="mt-4">
        <span className="text-sm text-gray-600">Categorias: </span>
        {selectedCategories.map((categoryId: string, index: number) => (
          <Badge key={categoryId} variant="secondary" className="ml-1">
            {getCategoryName(categoryId)}
            {index < selectedCategories.length - 1 && ", "}
          </Badge>
        ))}
      </div>
    </>
  );
};

export default EventFiltersDisplay;
