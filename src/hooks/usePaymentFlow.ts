import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { canAccessPayment, initializePayment } from "@/services/simulationService";
import { getSessionId } from "@/utils/sessionStorage";

interface PaymentFlowState {
  canProceed: boolean;
  needsAuth: boolean;
  isLoading: boolean;
  error: string | null;
}

export const usePaymentFlow = (simulationId: string) => {
  const { user, isLoading: authLoading } = useAuth();
  const [state, setState] = useState<PaymentFlowState>({
    canProceed: false,
    needsAuth: false,
    isLoading: true,
    error: null
  });

  useEffect(() => {
    const checkPaymentAccess = async () => {
      if (authLoading) return;

      try {
        setState(prev => ({ ...prev, isLoading: true, error: null }));

        const sessionId = getSessionId();
        const hasAccess = await canAccessPayment(simulationId, user?.id, sessionId);

        if (!hasAccess) {
          setState({
            canProceed: false,
            needsAuth: false,
            isLoading: false,
            error: "Acesso negado à simulação"
          });
          return;
        }

        setState({
          canProceed: !!user,
          needsAuth: !user,
          isLoading: false,
          error: null
        });
      } catch (error) {
        console.error("Error checking payment access:", error);
        setState({
          canProceed: false,
          needsAuth: false,
          isLoading: false,
          error: "Erro ao verificar acesso"
        });
      }
    };

    checkPaymentAccess();
  }, [simulationId, user, authLoading]);

  const initializePaymentFlow = async () => {
    if (!state.canProceed) {
      throw new Error("Usuário não autenticado ou sem acesso");
    }

    const result = await initializePayment(simulationId, user?.id);
    return result;
  };

  return {
    ...state,
    initializePaymentFlow
  };
};