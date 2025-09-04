
import { Badge } from "@/components/ui/badge";

interface EventStatusBadgeProps {
  status: string;
}

const EventStatusBadge = ({ status }: EventStatusBadgeProps) => {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'programado':
        return { 
          label: 'Programado', 
          variant: 'default' as const,
          className: 'bg-blue-500 hover:bg-blue-600 text-white'
        };
      case 'prorrogado':
        return { 
          label: 'Prorrogado', 
          variant: 'default' as const,
          className: 'bg-orange-500 hover:bg-orange-600 text-white'
        };
      case 'redimensionado':
        return { 
          label: 'Redimensionado', 
          variant: 'default' as const,
          className: 'bg-teal-500 hover:bg-teal-600 text-white'
        };
      case 'reprogramado':
        return { 
          label: 'Reprogramado', 
          variant: 'default' as const,
          className: 'bg-purple-500 hover:bg-purple-600 text-white'
        };
      case 'em preparacao':
        return { 
          label: 'Em Preparação', 
          variant: 'default' as const,
          className: 'bg-amber-500 hover:bg-amber-600 text-white'
        };
      case 'a caminho':
        return { 
          label: 'A Caminho', 
          variant: 'default' as const,
          className: 'bg-indigo-500 hover:bg-indigo-600 text-white'
        };
      case 'entregue':
        return { 
          label: 'Entregue', 
          variant: 'default' as const,
          className: 'bg-green-500 hover:bg-green-600 text-white'
        };
      case 'finalizado':
        return { 
          label: 'Finalizado', 
          variant: 'default' as const,
          className: 'bg-emerald-500 hover:bg-emerald-600 text-white'
        };
      case 'cancelado':
        return { 
          label: 'Cancelado', 
          variant: 'destructive' as const,
          className: 'bg-red-500 hover:bg-red-600 text-white'
        };
      case 'atrasado':
        return { 
          label: 'Atrasado', 
          variant: 'default' as const,
          className: 'bg-red-400 hover:bg-red-500 text-white'
        };
      case 'aguardando pagamento':
        return { 
          label: 'Aguardando Pagamento', 
          variant: 'default' as const,
          className: 'bg-yellow-500 hover:bg-yellow-600 text-white'
        };
      case 'simulacao':
        return { 
          label: 'Simulação', 
          variant: 'secondary' as const,
          className: 'bg-purple-100 text-purple-800 hover:bg-purple-200'
        };
      default:
        return { 
          label: status, 
          variant: 'outline' as const,
          className: ''
        };
    }
  };

  const config = getStatusConfig(status);

  return (
    <Badge 
      variant={config.variant}
      className={config.className}
    >
      {config.label}
    </Badge>
  );
};

export default EventStatusBadge;
