import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Clock, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AwaitingApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AwaitingApprovalModal = ({ isOpen, onClose }: AwaitingApprovalModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center space-y-3">
          <div className="mx-auto w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
            <Clock className="w-8 h-8 text-orange-600" />
          </div>
          <DialogTitle className="text-xl font-semibold text-gray-900">
            Aguardando aprovação
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            Sua conta de fornecedor está sendo analisada
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <Alert className="border-orange-200 bg-orange-50">
            <AlertDescription className="text-orange-800">
              Sua solicitação de cadastro como fornecedor foi recebida e está sendo avaliada pelo nosso time. 
              Você receberá um email de confirmação quando sua conta for aprovada.
            </AlertDescription>
          </Alert>
          
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
              <span className="text-gray-700">Cadastro realizado com sucesso</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Clock className="w-4 h-4 text-orange-500 flex-shrink-0" />
              <span className="text-gray-700">Aguardando análise da documentação</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-4 h-4 border-2 border-gray-300 rounded-full flex-shrink-0"></div>
              <span className="text-gray-500">Aprovação e liberação do acesso</span>
            </div>
          </div>
          
          <div className="pt-4 border-t">
            <Button onClick={onClose} className="w-full">
              Entendi
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AwaitingApprovalModal;