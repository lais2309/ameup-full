
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, ArrowLeft } from "lucide-react";
import { EventSupplier } from "@/services/eventService";
import { toast } from "sonner";

interface MessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  supplier: EventSupplier;
  eventId: string;
}

const MessageModal = ({ isOpen, onClose, supplier, eventId }: MessageModalProps) => {
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const handleSendMessage = async () => {
    if (!message.trim()) {
      toast.error("Por favor, escreva uma mensagem");
      return;
    }

    setIsSending(true);
    
    try {
      // TODO: Implement message sending to supplier
      console.log("Sending message to supplier:", {
        supplierId: supplier.id,
        supplierName: supplier.supplier_name,
        eventId,
        message: message.trim()
      });
      
      toast.success("Mensagem enviada com sucesso!");
      setMessage("");
      onClose();
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Erro ao enviar mensagem. Tente novamente.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader className="flex flex-row items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <DialogTitle>Mensagem para {supplier.supplier_name}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <Textarea
            placeholder="Digite sua mensagem..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            className="resize-none"
          />
          
          <div className="flex gap-2">
            <Button
              onClick={handleSendMessage}
              disabled={isSending || !message.trim()}
              className="flex-1 bg-orange-500 hover:bg-orange-600"
            >
              <Send className="h-4 w-4 mr-2" />
              {isSending ? "Enviando..." : "Enviar Mensagem"}
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isSending}
            >
              Cancelar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default MessageModal;
