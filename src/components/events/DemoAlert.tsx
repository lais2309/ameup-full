
import { Alert, AlertDescription } from "@/components/ui/alert";

interface DemoAlertProps {
  page?: "events" | "details";
}

const DemoAlert = ({ page = "events" }: DemoAlertProps) => {
  return (
    <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-md">
      <h3 className="font-medium text-amber-800 mb-1">Modo de demonstração</h3>
      <p className="text-sm text-amber-700">
        {page === "events" 
          ? "Você está visualizando eventos de demonstração." 
          : "Você está visualizando um evento de demonstração."}
        <a href="/login" className="ml-1 text-primary underline">Faça login</a> para ver seus próprios eventos.
      </p>
    </div>
  );
};

export default DemoAlert;
