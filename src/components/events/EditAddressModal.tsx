import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import AddressConfirmationModal from "./AddressConfirmationModal";

interface EditAddressModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAddress: string;
  eventId: string;
  supplierId: string;
  supplierCategory: string;
  onAddressUpdate: (newAddress: string) => void;
}

const EditAddressModal = ({
  isOpen,
  onClose,
  currentAddress,
  eventId,
  supplierId,
  supplierCategory,
  onAddressUpdate
}: EditAddressModalProps) => {
  const [cep, setCep] = useState("");
  const [address, setAddress] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [loading, setLoading] = useState(false);
  const [updateMainAddress, setUpdateMainAddress] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [pendingAddress, setPendingAddress] = useState("");
  const { toast } = useToast();

  // Parse current address when modal opens
  useEffect(() => {
    if (isOpen && currentAddress) {
      parseAndFillAddress(currentAddress);
    } else if (isOpen) {
      // Reset fields if no current address
      setCep("");
      setAddress("");
      setNumber("");
      setComplement("");
      setCity("");
      setState("");
    }
  }, [isOpen, currentAddress]);

  const parseAndFillAddress = (addressStr: string) => {
    if (!addressStr || typeof addressStr !== 'string') return;

    // Reset all fields first
    setAddress("");
    setNumber("");
    setComplement("");
    setCity("");
    setState("");

    // Try different parsing strategies
    let parsed = false;

    // Strategy 1: Full format "Rua ABC, 123, Apto 1 - Cidade/UF"
    const fullFormatMatch = addressStr.match(/^(.+?),\s*(\d+)(?:,\s*(.+?))?\s*-\s*(.+?)\/(.+)$/);
    if (fullFormatMatch && !parsed) {
      setAddress(fullFormatMatch[1].trim());
      setNumber(fullFormatMatch[2].trim());
      setComplement(fullFormatMatch[3] ? fullFormatMatch[3].trim() : "");
      setCity(fullFormatMatch[4].trim());
      setState(fullFormatMatch[5].trim());
      parsed = true;
    }

    // Strategy 2: Simple format "Rua ABC, 123 - Cidade/UF"
    if (!parsed) {
      const simpleFormatMatch = addressStr.match(/^(.+?),\s*(\d+)\s*-\s*(.+?)\/(.+)$/);
      if (simpleFormatMatch) {
        setAddress(simpleFormatMatch[1].trim());
        setNumber(simpleFormatMatch[2].trim());
        setCity(simpleFormatMatch[3].trim());
        setState(simpleFormatMatch[4].trim());
        parsed = true;
      }
    }

    // Strategy 3: Format without city/state "Rua ABC, 123, Apto 1"
    if (!parsed) {
      const noLocationMatch = addressStr.match(/^(.+?),\s*(\d+)(?:,\s*(.+))?$/);
      if (noLocationMatch) {
        setAddress(noLocationMatch[1].trim());
        setNumber(noLocationMatch[2].trim());
        setComplement(noLocationMatch[3] ? noLocationMatch[3].trim() : "");
        parsed = true;
      }
    }

    // Strategy 4: Fallback - split by commas and try to identify parts
    if (!parsed) {
      const parts = addressStr.split(',').map(part => part.trim());
      
      // Check if last part contains city/state pattern
      const lastPart = parts[parts.length - 1];
      const cityStateMatch = lastPart.match(/^(.+?)\s*\/\s*(.+)$/);
      
      if (cityStateMatch) {
        setCity(cityStateMatch[1].trim());
        setState(cityStateMatch[2].trim());
        
        // Remove city/state from parts
        const addressParts = parts.slice(0, -1);
        
        if (addressParts.length > 0) {
          setAddress(addressParts[0]);
        }
        if (addressParts.length > 1 && /^\d+$/.test(addressParts[1])) {
          setNumber(addressParts[1]);
        }
        if (addressParts.length > 2) {
          setComplement(addressParts.slice(2).join(', '));
        }
      } else {
        // No city/state pattern found, treat as address components only
        if (parts.length > 0) {
          setAddress(parts[0]);
        }
        if (parts.length > 1 && /^\d+$/.test(parts[1])) {
          setNumber(parts[1]);
        } else if (parts.length > 1) {
          setCity(parts[1]);
        }
        if (parts.length > 2) {
          if (/^\d+$/.test(parts[1])) {
            setComplement(parts.slice(2).join(', '));
          } else {
            setState(parts[2]);
          }
        }
      }
    }
  };

  const fetchAddressFromCep = async (cepValue: string) => {
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cepValue}/json/`);
      const data = await response.json();
      
      if (data.erro) {
        toast({
          title: "CEP não encontrado",
          description: "Verifique o CEP informado",
          variant: "destructive"
        });
        return;
      }

      setAddress(data.logradouro);
      setCity(data.localidade);
      setState(data.uf);
    } catch (error) {
      toast({
        title: "Erro ao buscar CEP",
        description: "Tente novamente",
        variant: "destructive"
      });
    }
  };

  const handleCepChange = (value: string) => {
    setCep(value);
    if (value.length === 8) {
      fetchAddressFromCep(value);
    }
  };

  const handleSave = async () => {
    if (!address || !city || !state) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha endereço, cidade e estado",
        variant: "destructive"
      });
      return;
    }

    const newAddress = `${address}${number ? `, ${number}` : ''}${complement ? `, ${complement}` : ''} - ${city}/${state}`;
    
    // Check if it's decoration category and needs confirmation
    if (supplierCategory === 'decoracao_descartaveis') {
      setPendingAddress(newAddress);
      setShowConfirmation(true);
      return;
    }

    // For salgados and doces, automatically update main address
    if (supplierCategory === 'salgados' || supplierCategory === 'doces') {
      setUpdateMainAddress(true);
    }

    await saveAddress(newAddress, supplierCategory === 'salgados' || supplierCategory === 'doces');
  };

  const handleConfirmation = async (isMainAddress: boolean) => {
    setShowConfirmation(false);
    await saveAddress(pendingAddress, isMainAddress);
  };

  const saveAddress = async (newAddress: string, shouldUpdateMain: boolean) => {
    setLoading(true);
    
    console.log('[EditAddressModal] Salvando endereço:', {
      newAddress,
      shouldUpdateMain,
      eventId,
      supplierId,
      supplierCategory
    });
    
    try {
      // Update delivery_supplier address
      const { data: event, error: fetchError } = await supabase
        .from('events')
        .select('delivery_supplier')
        .eq('id', eventId)
        .single();

      console.log('[EditAddressModal] Dados do evento:', event);
      
      if (fetchError) {
        console.error('[EditAddressModal] Erro ao buscar evento:', fetchError);
        throw fetchError;
      }

      const deliverySuppliers = Array.isArray(event.delivery_supplier) 
        ? event.delivery_supplier as any[]
        : [];

      let updatedDeliverySupplier;

      if (shouldUpdateMain) {
        // Update all suppliers in salgados and doces categories
        updatedDeliverySupplier = deliverySuppliers.map((supplier: any) => {
          if (supplier.category === 'salgados' || supplier.category === 'doces') {
            return { ...supplier, delivery_address: newAddress };
          }
          return supplier;
        });

        // Update main event address with individual fields
        const { error: mainAddressError } = await supabase
          .from('events')
          .update({ 
            address_location: address,
            address_number: number || null,
            address_complement: complement || null,
            address_city: city,
            address_state: state,
            address_code: cep || null
          })
          .eq('id', eventId);

        if (mainAddressError) throw mainAddressError;
      } else {
        // Update only the specific supplier
        updatedDeliverySupplier = deliverySuppliers.map((supplier: any) => 
          supplier.supplier_id === supplierId 
            ? { ...supplier, delivery_address: newAddress }
            : supplier
        );
      }

      console.log('[EditAddressModal] Atualizando delivery_supplier:', updatedDeliverySupplier);
      
      const { error: updateError } = await supabase
        .from('events')
        .update({ delivery_supplier: updatedDeliverySupplier })
        .eq('id', eventId);

      if (updateError) {
        console.error('[EditAddressModal] Erro ao atualizar delivery_supplier:', updateError);
        throw updateError;
      }
      
      console.log('[EditAddressModal] Endereço atualizado com sucesso!');

      onAddressUpdate(newAddress);
      toast({
        title: "Endereço atualizado",
        description: "O endereço foi atualizado com sucesso"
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
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Endereço de Entrega</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="cep">CEP</Label>
              <Input
                id="cep"
                value={cep}
                onChange={(e) => handleCepChange(e.target.value)}
                placeholder="00000-000"
                maxLength={8}
              />
            </div>

            <div>
              <Label htmlFor="address">Endereço *</Label>
              <Input
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Nome da rua"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="number">Número</Label>
                <Input
                  id="number"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="123"
                />
              </div>
              <div>
                <Label htmlFor="complement">Complemento</Label>
                <Input
                  id="complement"
                  value={complement}
                  onChange={(e) => setComplement(e.target.value)}
                  placeholder="Apto 101"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="city">Cidade *</Label>
                <Input
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Cidade"
                />
              </div>
              <div>
                <Label htmlFor="state">Estado *</Label>
                <Input
                  id="state"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="UF"
                  maxLength={2}
                />
              </div>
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

      <AddressConfirmationModal
        isOpen={showConfirmation}
        onClose={() => setShowConfirmation(false)}
        onConfirm={handleConfirmation}
      />
    </>
  );
};

export default EditAddressModal;
