
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface AddressConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (isMainAddress: boolean) => void;
}

const AddressConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm
}: AddressConfirmationModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Confirmar Endereço</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Este é também o endereço principal da festa?
          </p>
          
          <div className="flex gap-2 pt-4">
            <Button 
              variant="outline" 
              onClick={() => onConfirm(false)} 
              className="flex-1"
            >
              Não
            </Button>
            <Button 
              onClick={() => onConfirm(true)} 
              className="flex-1"
            >
              Sim
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddressConfirmationModal;
