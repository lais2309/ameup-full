
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Copy, MessageCircle, Phone } from "lucide-react";

interface WhatsAppFallbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  phoneNumber: string;
  message: string;
  onCopyNumber: (text: string) => void;
  onCopyMessage: (text: string) => void;
}

const WhatsAppFallbackModal = ({
  isOpen,
  onClose,
  phoneNumber,
  message,
  onCopyNumber,
  onCopyMessage
}: WhatsAppFallbackModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-green-600" />
            Contato via WhatsApp
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Não foi possível abrir o WhatsApp automaticamente. Use as informações abaixo para entrar em contato:
          </p>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-gray-500" />
                <span className="font-mono text-sm">{phoneNumber}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onCopyNumber(phoneNumber)}
                className="flex items-center gap-1"
              >
                <Copy className="h-3 w-3" />
                Copiar
              </Button>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Mensagem:</label>
              <div className="flex items-start justify-between p-3 bg-gray-50 rounded-lg">
                <p className="text-sm flex-1 mr-2">Olá! Preciso de ajuda com meu evento</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onCopyMessage("Olá! Preciso de ajuda com meu evento")}
                  className="flex items-center gap-1 shrink-0"
                >
                  <Copy className="h-3 w-3" />
                  Copiar
                </Button>
              </div>
            </div>
          </div>
          
          <div className="text-xs text-muted-foreground p-3 bg-blue-50 rounded-lg">
            <p className="font-medium mb-1">Como usar:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Abra o WhatsApp no seu celular</li>
              <li>Inicie uma nova conversa</li>
              <li>Digite ou cole o número acima</li>
              <li>Cole a mensagem copiada</li>
            </ol>
          </div>
          
          <Button onClick={onClose} className="w-full">
            Entendi
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WhatsAppFallbackModal;
