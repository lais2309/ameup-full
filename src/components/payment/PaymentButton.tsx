
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { PaymentAuthModal } from "./PaymentAuthModal";
import { canAccessPayment } from "@/services/simulationService";
import { getSessionId } from "@/utils/sessionStorage";
import { toast } from "sonner";

interface PaymentButtonProps {
  simulationId: string;
  amount: number;
  disabled?: boolean;
}

export const PaymentButton = ({ simulationId, amount, disabled }: PaymentButtonProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePaymentClick = async () => {
    setIsProcessing(true);

    try {
      // Verificar se usuário tem acesso à simulação
      const sessionId = getSessionId();
      const hasAccess = await canAccessPayment(simulationId, user?.id, sessionId);
      
      if (!hasAccess) {
        toast.error("Você não tem acesso a esta simulação");
        return;
      }

      // Se usuário não está logado, mostrar modal de autenticação
      if (!user) {
        setShowAuthModal(true);
        return;
      }

      // Redirecionar para página de checkout
      navigate(`/checkout/${simulationId}`);
      
    } catch (error) {
      console.error("Error handling payment click:", error);
      toast.error("Erro ao processar pagamento");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAuthSuccess = async () => {
    setShowAuthModal(false);
    // Aguardar um pouco para garantir que o contexto de auth foi atualizado
    setTimeout(() => {
      navigate(`/checkout/${simulationId}`);
    }, 1000);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  return (
    <>
      <Button
        onClick={handlePaymentClick}
        disabled={disabled || isProcessing}
        size="lg"
        className="w-full"
      >
        {isProcessing ? "Processando..." : `Pagar ${formatPrice(amount)}`}
      </Button>

      <PaymentAuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={handleAuthSuccess}
        simulationId={simulationId}
      />
    </>
  );
};
