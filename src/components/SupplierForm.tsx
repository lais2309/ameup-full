
import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import SupplierFormFields, { FormData } from "./supplier-form/SupplierFormFields";
import SuccessMessage from "./supplier-form/SuccessMessage";
import { SUPPLIER_CATEGORIES } from "./supplier-form/constants";
import { useAuth } from "@/context/AuthContext";

interface SupplierFormProps {
  isOpen: boolean;
  onClose: () => void;
}

const SupplierForm = ({ isOpen, onClose }: SupplierFormProps) => {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signUpSupplier } = useAuth();
  
  const onSubmit = async (data: FormData) => {
    setLoading(true);

    // Validações básicas
    if (!data.termsAccepted) {
      toast({
        title: "Erro no formulário",
        description: "Você precisa aceitar os termos de uso para continuar",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }
    
    if (data.categories.length === 0) {
      toast({
        title: "Erro no formulário",
        description: "Selecione pelo menos uma categoria",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    // Validação de senhas
    if (data.password !== data.confirmPassword) {
      toast({
        title: "Erro no formulário",
        description: "As senhas não coincidem",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    if (data.password.length < 6) {
      toast({
        title: "Erro no formulário",
        description: "A senha deve ter pelo menos 6 caracteres",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      // Usar signUpSupplier para criar conta autenticada e registro completo
      const { error } = await signUpSupplier(data.email, data.password, data);

      if (error) {
        console.error('Erro ao criar conta:', error);
        
        // Tratar erros específicos
        if (error.message?.includes('User already registered')) {
          toast({
            title: "Email já cadastrado",
            description: "Este email já está cadastrado. Tente fazer login ou use outro email.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Erro ao criar conta",
            description: "Ocorreu um erro ao processar seu cadastro. Tente novamente.",
            variant: "destructive",
          });
        }
        setLoading(false);
        return;
      }

      toast({
        title: "Cadastro realizado com sucesso!",
        description: "Verifique seu email para confirmar a conta. Após aprovação do admin, você poderá fazer login no painel de fornecedor.",
      });
      
      setLoading(false);
      setIsSubmitted(true);
      
    } catch (error) {
      console.error('Erro ao enviar cadastro:', error);
      toast({
        title: "Erro inesperado",
        description: "Ocorreu um erro inesperado. Tente novamente mais tarde.",
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  const handleReset = () => {
    setIsSubmitted(false);
    onClose();
  };

  const handleClose = () => {
    setIsSubmitted(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Cadastro de Fornecedor</DialogTitle>
        </DialogHeader>
        
        {isSubmitted ? (
          <SuccessMessage onReset={handleReset} />
        ) : (
          <div className="mt-4">
            <p className="text-muted-foreground mb-6">
              Preencha o formulário abaixo para se tornar um fornecedor parceiro da AmeUp
            </p>
            <SupplierFormFields 
              categories={SUPPLIER_CATEGORIES}
              onSubmit={onSubmit}
              loading={loading}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default SupplierForm;
