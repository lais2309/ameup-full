
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface EditGuestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentGuests: number;
  eventId: string;
  onGuestsUpdate: (newGuests: number) => void;
}

const EditGuestsModal = ({
  isOpen,
  onClose,
  currentGuests,
  eventId,
  onGuestsUpdate
}: EditGuestsModalProps) => {
  const [guests, setGuests] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Preencher com o número atual de convidados quando o modal abrir
  useEffect(() => {
    if (isOpen) {
      setGuests(currentGuests.toString());
    }
  }, [isOpen, currentGuests]);

  const handleSave = async () => {
    const newGuests = parseInt(guests);
    
    if (isNaN(newGuests) || newGuests <= 0) {
      toast({
        title: "Número inválido",
        description: "Informe um número válido de convidados",
        variant: "destructive"
      });
      return;
    }

    if (newGuests < currentGuests) {
      toast({
        title: "Número inválido",
        description: "Não é possível reduzir número de horas",
        variant: "destructive"
      });
      return;
    }

    if (newGuests > currentGuests) {
      // Redirecionar para tela de pagamento
      toast({
        title: "Redirecionando para pagamento",
        description: "Você será redirecionado para efetuar o pagamento dos convidados adicionais"
      });
      // TODO: Implement payment redirection
      onClose();
      return;
    }

    // Se o número for igual, apenas fechar
    if (newGuests === currentGuests) {
      onClose();
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('events')
        .update({ guest_count: newGuests })
        .eq('id', eventId);

      if (error) throw error;

      onGuestsUpdate(newGuests);
      toast({
        title: "Número de convidados atualizado",
        description: "A informação foi atualizada com sucesso"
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
          <DialogTitle>Editar Número de Convidados</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="guests">Número de Convidados</Label>
            <Input
              id="guests"
              type="number"
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
              min={currentGuests}
              placeholder="Número de convidados"
            />
            <p className="text-sm text-muted-foreground mt-1">
              Convidados atuais: {currentGuests} (não é possível reduzir número de horas)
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

export default EditGuestsModal;
