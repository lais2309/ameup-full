
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface EditHoursModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentHours: number;
  eventId: string;
  supplierId: string;
  onHoursUpdate: (newHours: number) => void;
}

const EditHoursModal = ({
  isOpen,
  onClose,
  currentHours,
  eventId,
  supplierId,
  onHoursUpdate
}: EditHoursModalProps) => {
  const [hours, setHours] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Preencher com as horas atuais quando o modal abrir
  useEffect(() => {
    if (isOpen) {
      setHours(currentHours.toString());
    }
  }, [isOpen, currentHours]);

  const handleSave = async () => {
    const newHours = parseInt(hours);
    
    if (isNaN(newHours) || newHours < currentHours) {
      toast({
        title: "Horas inválidas",
        description: "Não é possível reduzir número de horas",
        variant: "destructive"
      });
      return;
    }

    if (newHours > currentHours) {
      // Redirect to payment page (not implemented yet)
      toast({
        title: "Redirecionando para pagamento",
        description: "Você será redirecionado para efetuar o pagamento das horas extras"
      });
      // TODO: Implement payment redirection
      onClose();
      return;
    }

    setLoading(true);
    try {
      // Update suppliers_product table with new hours
      const { error } = await supabase
        .from('suppliers_product')
        .update({ event_hour_time: newHours })
        .eq('supplier_id', supplierId);

      if (error) throw error;

      onHoursUpdate(newHours);
      toast({
        title: "Horas atualizadas",
        description: "As horas contratadas foram atualizadas com sucesso"
      });
      onClose();
    } catch (error) {
      toast({
        title: "Erro ao atualizar",
        description: "Tente novamente",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Horas Contratadas</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="hours">Horas Contratadas</Label>
            <Input
              id="hours"
              type="number"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              min={currentHours}
              placeholder="Número de horas"
            />
            <p className="text-sm text-muted-foreground mt-1">
              Horas atuais: {currentHours}h (não é possível reduzir número de horas)
            </p>
          </div>

          <div className="flex gap-2 pt-4">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={loading} className="flex-1">
              {loading ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditHoursModal;
