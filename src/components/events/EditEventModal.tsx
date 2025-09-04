import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Event } from "@/services/eventService";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";

interface EditEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: Event;
  onEventUpdated: (updatedEvent: Event) => void;
  readOnly?: boolean;
  status?: string;
}

const EditEventModal = ({ isOpen, onClose, event, onEventUpdated, readOnly = false, status }: EditEventModalProps) => {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    eventDate: new Date(),
    startTime: "",
    guestCount: 0,
    cep: "",
    address: "",
    number: "",
    complement: ""
  });
  
  const [isSaving, setIsSaving] = useState(false);
  const [addressLoading, setAddressLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Load real data from backend
  useEffect(() => {
    const loadEventData = async () => {
      try {
        setIsLoading(true);
        
        // Load user profile data
        const { data: { user } } = await supabase.auth.getUser();
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, phone, email')
          .eq('id', user?.id)
          .single();

        setFormData({
          name: profile?.full_name || (event as any).party_name || "",
          phone: profile?.phone || "",
          email: profile?.email || "",
          eventDate: event.event_date ? new Date(event.event_date) : new Date(),
          startTime: (event as any).party_time || "",
          guestCount: parseInt(event.guest_count.toString()),
          cep: (event as any).address_code || "",
          address: (event as any).address_location || "",
          number: (event as any).address_number || "",
          complement: (event as any).address_complement || ""
        });
      } catch (error) {
        console.error("Error loading event data:", error);
        toast.error("Erro ao carregar dados do evento");
      } finally {
        setIsLoading(false);
      }
    };

    if (isOpen) {
      loadEventData();
    }
  }, [isOpen, event]);

  const handleInputChange = (field: string, value: string | number | Date) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const fetchAddressFromCEP = async (cep: string) => {
    if (cep.length !== 9) return;
    
    setAddressLoading(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep.replace('-', '')}/json/`);
      const data = await response.json();
      
      if (!data.erro) {
        setFormData(prev => ({
          ...prev,
          address: data.logradouro || ""
        }));
        toast.success("Endereço encontrado!");
      } else {
        toast.error("CEP não encontrado");
      }
    } catch (error) {
      console.error("Error fetching address:", error);
      toast.error("Erro ao buscar endereço");
    } finally {
      setAddressLoading(false);
    }
  };

  const handleCEPChange = (value: string) => {
    const formatted = value
      .replace(/\D/g, '')
      .replace(/(\d{5})(\d{3})/, '$1-$2')
      .slice(0, 9);
    
    handleInputChange('cep', formatted);
    
    if (formatted.length === 9) {
      fetchAddressFromCEP(formatted);
    }
  };

  const needsPayment = formData.guestCount > event.guest_count;
  
  const canEditAddress = () => {
    const disabledStatuses = ['finalizado', 'cancelado', 'concluido'];
    return !disabledStatuses.includes(status?.toLowerCase() || '');
  };

  const handleSave = async () => {
    if (needsPayment) {
      handlePaymentSummary();
      return;
    }

    setIsSaving(true);
    
    try {
      // Update event in database
      const { error } = await supabase
        .from('events')
        .update({
          guest_count: formData.guestCount,
          address_location: formData.address,
          address_number: formData.number,
          address_complement: formData.complement,
          updated_at: new Date().toISOString()
        })
        .eq('id', event.id);

      if (error) {
        throw error;
      }

      const updatedEvent = {
        ...event,
        guest_count: formData.guestCount,
        address_location: formData.address,
        address_number: formData.number,
        address_complement: formData.complement,
      };

      onEventUpdated(updatedEvent);
      toast.success("Alterações confirmadas! Fornecedores foram notificados.");
      onClose();
    } catch (error) {
      console.error("Error updating event:", error);
      toast.error("Erro ao salvar alterações. Tente novamente.");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePaymentSummary = () => {
    const guestDiff = Math.max(0, formData.guestCount - event.guest_count);
    const additionalGuestCost = guestDiff * 15;

    if (additionalGuestCost > 0) {
      toast.info(`Valor adicional: R$ ${additionalGuestCost.toFixed(2)}. Redirecionando para pagamento...`);
      console.log("Additional payment needed:", {
        guestDiff,
        additionalGuestCost
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{readOnly ? "Detalhes do Evento" : "Informações do Evento"}</DialogTitle>
        </DialogHeader>
        
        {!readOnly && (
          <div className="text-sm text-muted-foreground mb-6">
            Altere as informações do seu evento conforme necessário.
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Dados do Evento */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg border-b pb-2">Dados do Evento</h3>
                
                <div className="space-y-2">
                  <Label>Data do Evento</Label>
                  <Input
                    value={formData.eventDate ? format(formData.eventDate, "dd/MM/yyyy", { locale: ptBR }) : ""}
                    className="w-full bg-muted/50"
                    readOnly
                    disabled
                  />
                </div>

                <div className="space-y-2">
                  <Label>Horário de Início</Label>
                  <Input
                    value={formData.startTime}
                    className="w-full bg-muted/50"
                    placeholder="18:00"
                    readOnly
                    disabled
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Número de Convidados</Label>
                  <Input
                    value={formData.guestCount}
                    className="w-full bg-muted/50"
                    type="number"
                    readOnly
                    disabled
                  />
                </div>
              </div>

              {/* Dados da Localização */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg border-b pb-2">Dados da Localização</h3>
                
                <div className="space-y-2">
                  <Label>CEP</Label>
                  <Input
                    value={formData.cep}
                    onChange={(e) => handleCEPChange(e.target.value)}
                    className={`w-full ${!canEditAddress() ? 'bg-muted/50' : ''}`}
                    placeholder="00000-000"
                    disabled={addressLoading || !canEditAddress()}
                    readOnly={!canEditAddress()}
                  />
                  {addressLoading && <p className="text-sm text-muted-foreground">Buscando endereço...</p>}
                  {!canEditAddress() && <p className="text-sm text-muted-foreground">Endereço não pode ser alterado para este status de evento.</p>}
                </div>
                
                <div className="space-y-2">
                  <Label>Endereço do Evento</Label>
                  <Textarea
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    className={`w-full min-h-[80px] resize-none ${!canEditAddress() ? 'bg-muted/50' : ''}`}
                    placeholder="Digite o endereço completo do evento"
                    disabled={!canEditAddress()}
                    readOnly={!canEditAddress()}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Número</Label>
                  <Input
                    value={formData.number}
                    onChange={(e) => handleInputChange('number', e.target.value)}
                    className={`w-full ${!canEditAddress() ? 'bg-muted/50' : ''}`}
                    placeholder="123"
                    disabled={!canEditAddress()}
                    readOnly={!canEditAddress()}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Complemento</Label>
                  <Input
                    value={formData.complement}
                    onChange={(e) => handleInputChange('complement', e.target.value)}
                    className={`w-full ${!canEditAddress() ? 'bg-muted/50' : ''}`}
                    placeholder="Apto, casa, etc."
                    disabled={!canEditAddress()}
                    readOnly={!canEditAddress()}
                  />
                </div>
              </div>
            </div>

            {needsPayment && (
              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
                <div className="flex">
                  <div className="ml-3">
                    <p className="text-sm text-yellow-700">
                      <strong>⚠️ Importante</strong>
                    </p>
                    <p className="text-sm text-yellow-700 mt-1">
                      Você poderá alterar o número de convidados até 1 dia antes do evento, após essa data só serão permitidas as alterações dos dados pessoais.
                    </p>
                    <p className="text-sm text-yellow-700 mt-2">
                      Aqui pela plataforma você pode, apenas, aumentar o número de convidados para o seu evento. Se você deseja diminuir o número de convidados, entre em contato direto com o fornecedor.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {!readOnly && (
              <div className="flex justify-center">
                <Button
                  onClick={handleSave}
                  disabled={isSaving || isLoading}
                  className="bg-green-500 hover:bg-green-600 text-white px-8"
                >
                  {isSaving ? "Salvando..." : "Confirmar Alterações"}
                </Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EditEventModal;