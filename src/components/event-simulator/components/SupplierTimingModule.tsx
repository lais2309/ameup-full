import { Clock } from "lucide-react";
import TimeSelectionCard from "./TimeSelectionCard";
import { getSupplierImageUrl } from "../utils/imageUtils";

interface SupplierTimingModuleProps {
  supplier: {
    id: string;
    name: string;
    logo_url?: string;
  };
  value: string;
  onChange: (time: string) => void;
  hasError?: boolean;
  errorMessage?: string;
  timeArrival?: string;
}

const SupplierTimingModule = ({ 
  supplier, 
  value, 
  onChange, 
  hasError, 
  errorMessage,
  timeArrival 
}: SupplierTimingModuleProps) => {
  const supplierLogo = getSupplierImageUrl(supplier, "/placeholder.svg");

  return (
    <div className="animate-in slide-in-from-top-2 duration-300 space-y-3">
      <TimeSelectionCard
        title={supplier.name}
        subtitle="Horário de início dos serviços"
        value={value}
        onChange={onChange}
        placeholder="Selecionar horário"
        icon={
          <img 
            src={supplierLogo} 
            alt={`Logo ${supplier.name}`}
            className="w-5 h-5 rounded-full object-cover"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = "/placeholder.svg";
            }}
          />
        }
        hasError={hasError}
        errorMessage={errorMessage}
      />
      
      {/* Arrival time information - only show when time is selected */}
      {value && timeArrival && (
        <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-lg animate-in slide-in-from-top-1 duration-200">
          <p className="text-sm text-black">
            <span className="font-medium">💡 Para seu evento ser perfeito:</span> Planejamos chegar <strong>{timeArrival}</strong> antes do início dos serviços começar
          </p>
        </div>
      )}
    </div>
  );
};

export default SupplierTimingModule;