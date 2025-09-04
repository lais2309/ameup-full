
import { useState } from 'react';
import { toast } from 'sonner';

export const useWhatsAppContact = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [showFallbackModal, setShowFallbackModal] = useState(false);
  const [contactInfo, setContactInfo] = useState<{
    phoneNumber: string;
    message: string;
  } | null>(null);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Número copiado para a área de transferência!');
    } catch (error) {
      console.error('Erro ao copiar:', error);
      toast.error('Não foi possível copiar o número');
    }
  };

  const tryWhatsAppMethod = async (url: string): Promise<boolean> => {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const popup = window.open(url, '_blank');
      
      // Verifica se a janela foi bloqueada
      if (!popup || popup.closed || typeof popup.closed === 'undefined') {
        resolve(false);
        return;
      }

      // Timeout para detectar se o redirecionamento funcionou
      const checkClosed = () => {
        if (popup.closed || Date.now() - startTime > 3000) {
          resolve(true);
        } else {
          setTimeout(checkClosed, 500);
        }
      };
      
      checkClosed();
    });
  };

  const handleWhatsAppContact = async () => {
    setIsLoading(true);
    const phoneNumber = "5511914935333"; // Número correto da Ame
    const message = "Olá! Preciso de ajuda com meu evento";
    
    setContactInfo({ phoneNumber, message });

    const methods = [
      `whatsapp://send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`,
      `https://web.whatsapp.com/send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`,
      `https://api.whatsapp.com/send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`
    ];

    console.log('Tentando contato via WhatsApp...');
    
    let success = false;
    for (const method of methods) {
      try {
        console.log(`Tentando método: ${method}`);
        success = await tryWhatsAppMethod(method);
        if (success) {
          toast.success('Redirecionando para o WhatsApp...');
          break;
        }
      } catch (error) {
        console.error('Erro ao tentar método:', method, error);
      }
    }

    if (!success) {
      console.log('Todos os métodos falharam, mostrando modal de fallback');
      setShowFallbackModal(true);
      toast.info('Não foi possível abrir o WhatsApp automaticamente');
    }

    setIsLoading(false);
  };

  return {
    handleWhatsAppContact,
    isLoading,
    showFallbackModal,
    setShowFallbackModal,
    contactInfo,
    copyToClipboard
  };
};
