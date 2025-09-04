
import { Badge } from "@/components/ui/badge";

interface StatusBadgeProps {
  status: string;
  showIcon?: boolean;
}

export const StatusBadge = ({ status, showIcon = true }: StatusBadgeProps) => {
  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Pendente';
      case 'programado':
        return 'Programado';
      case 'in_progress':
        return 'Em Andamento';
      case 'completed':
        return 'Finalizado';
      case 'cancelled':
        return 'Cancelado';
      case 'delayed':
        return 'Atrasado';
      case 'extended':
        return 'Prorrogado';
      default:
        return status;
    }
  };

  const getStatusStyles = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'programado':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'completed':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      case 'in_progress':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'delayed':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'extended':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <Badge className={`${getStatusStyles(status)} font-medium`}>
      {getStatusText(status)}
    </Badge>
  );
};

export default StatusBadge;
