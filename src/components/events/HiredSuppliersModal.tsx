
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MessageSquare, Phone, Mail, ArrowLeft } from "lucide-react";
import { EventSupplier } from "@/services/eventService";
import MessageModal from "./MessageModal";

interface HiredSuppliersModalProps {
  isOpen: boolean;
  onClose: () => void;
  suppliers: EventSupplier[];
  eventId: string;
}

const HiredSuppliersModal = ({ isOpen, onClose, suppliers, eventId }: HiredSuppliersModalProps) => {
  const [selectedSupplier, setSelectedSupplier] = useState<EventSupplier | null>(null);
  const [showMessageModal, setShowMessageModal] = useState(false);

  const handleSendMessage = (supplier: EventSupplier) => {
    setSelectedSupplier(supplier);
    setShowMessageModal(true);
  };

  const closeMessageModal = () => {
    setShowMessageModal(false);
    setSelectedSupplier(null);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader className="flex flex-row items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <DialogTitle>Fornecedores Contratados</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {suppliers.map((supplier) => (
              <div key={supplier.id} className="border rounded-lg p-4 bg-white">
                <div className="flex items-start gap-4">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {supplier.supplier_name?.charAt(0) || 'F'}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-lg">{supplier.supplier_name}</h3>
                      <Badge variant="secondary" className="text-xs">
                        {supplier.supplier_service}
                      </Badge>
                    </div>
                    
                    <div className="text-sm text-gray-600 mb-3">
                      <p><strong>Cardápio Escolhido:</strong></p>
                      <p className="text-gray-800">Brigadeiros gourmet, Beijinhos especiais, Bem-casados artesanais, Docinhos de festa</p>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                      <div className="flex items-center gap-1">
                        <Phone className="h-4 w-4 text-green-600" />
                        <span>Telefone:</span>
                        <span className="text-gray-800">(11) 99999-1111</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Mail className="h-4 w-4 text-blue-600" />
                        <span>E-mail:</span>
                        <span className="text-gray-800">contato@docesesabores.com.br</span>
                      </div>
                    </div>
                    
                    <Button
                      onClick={() => handleSendMessage(supplier)}
                      className="bg-orange-500 hover:bg-orange-600 text-white"
                      size="sm"
                    >
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Enviar Mensagem
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {selectedSupplier && (
        <MessageModal
          isOpen={showMessageModal}
          onClose={closeMessageModal}
          supplier={selectedSupplier}
          eventId={eventId}
        />
      )}
    </>
  );
};

export default HiredSuppliersModal;
