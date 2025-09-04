import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { processEncryptionErrors } from '@/utils/paymentErrorMapping';

// Declaração global para o SDK do PagBank
declare global {
  interface Window {
    PagSeguro: {
      encryptCard: (params: {
        publicKey: string;
        holder: string;
        number: string;
        expMonth: string;
        expYear: string;
        securityCode: string;
      }) => {
        encryptedCard: string;
        hasErrors: boolean;
        errors: any[];
      };
    };
  }
}

interface PagBankCardData {
  cardNumber: string;
  cardName: string;
  expiryMonth: string;
  expiryYear: string;
  cvv: string;
}

export const usePagBankIntegration = () => {
  const [isProcessing, setIsProcessing] = useState(false);

  const createPublicKey = async (): Promise<string | null> => {
    try {
      console.log('Iniciando criação de chave pública PagBank...');
      const { data, error } = await supabase.functions.invoke('create-pagbank-publickey');
      
      if (error) {
        console.error('Error creating PagBank public key:', error);
        
        // Mensagens de erro mais específicas
        if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
          toast({
            title: "Erro de Autenticação",
            description: "Sessão expirada. Faça login novamente.",
            variant: "destructive"
          });
        } else if (error.message?.includes('Invalid URL')) {
          toast({
            title: "Erro de Configuração",
            description: "Configuração do sistema de pagamento inválida. Contate o suporte.",
            variant: "destructive"
          });
        } else {
          toast({
            title: "Erro",
            description: "Não foi possível gerar a chave de segurança. Tente novamente.",
            variant: "destructive"
          });
        }
        return null;
      }

      if (!data?.public_key) {
        console.error('No public key returned:', data);
        toast({
          title: "Erro",
          description: "Resposta inválida do servidor de pagamento.",
          variant: "destructive"
        });
        return null;
      }

      console.log('Chave pública criada com sucesso');
      return data.public_key;
    } catch (error) {
      console.error('Error in createPublicKey:', error);
      toast({
        title: "Erro",
        description: "Erro interno. Tente novamente.",
        variant: "destructive"
      });
      return null;
    }
  };

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const encryptCardData = async (
    cardData: PagBankCardData,
    publicKey: string,
    maxRetries: number = 3
  ): Promise<string | null> => {
    let lastError: any = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        // Verificar se o SDK está disponível
        if (!window.PagSeguro || !window.PagSeguro.encryptCard) {
          throw new Error('SDK do PagBank não está disponível');
        }

        console.log(`pagbank 2 + encrypted | Attempt ${attempt + 1}/${maxRetries}`);

        const card = window.PagSeguro.encryptCard({
          publicKey: publicKey,
          holder: cardData.cardName,
          number: cardData.cardNumber.replace(/\s/g, ''), // Remove espaços
          expMonth: cardData.expiryMonth,
          expYear: cardData.expiryYear,
          securityCode: cardData.cvv
        });

        if (card.hasErrors) {
          console.error('PagBank encryption errors:', card.errors);
          
          // Processar erros específicos e obter mensagens customizadas
          const customMessages = await processEncryptionErrors(card.errors);
          
          // Exibir mensagens de erro específicas para o usuário
          if (customMessages.length > 0) {
            customMessages.forEach(message => {
              toast({
                title: "Erro nos dados do cartão",
                description: message,
                variant: "destructive"
              });
            });
          }
          
          throw new Error(`Erro na criptografia: ${card.errors.join(', ')}`);
        }

        const encrypted = card.encryptedCard;
        console.log('pagbank 2 + encrypted | Success:', encrypted.substring(0, 20) + '...');
        
        return encrypted;

      } catch (error) {
        lastError = error;
        console.error(`Encryption attempt ${attempt + 1} failed:`, error);
        
        // Se não é o último retry, aguardar com exponential backoff
        if (attempt < maxRetries - 1) {
          const backoffTime = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
          console.log(`Retrying in ${backoffTime}ms...`);
          await sleep(backoffTime);
        }
      }
    }

    // Se chegou aqui, todas as tentativas falharam
    console.error('All encryption attempts failed:', lastError);
    return null;
  };

  const processCardEncryption = async (cardData: PagBankCardData): Promise<string | null> => {
    setIsProcessing(true);
    
    try {
      // Passo 1: Criar chave pública
      const publicKey = await createPublicKey();
      if (!publicKey) {
        setIsProcessing(false);
        return null;
      }

      // Passo 2: Criptografar dados do cartão
      const encrypted = await encryptCardData(cardData, publicKey);
      if (!encrypted) {
        toast({
          title: "Erro",
          description: "Não foi possível processar os dados do cartão. Tente novamente.",
          variant: "destructive"
        });
        setIsProcessing(false);
        return null;
      }

      setIsProcessing(false);
      return encrypted;

    } catch (error) {
      console.error('Error in processCardEncryption:', error);
      toast({
        title: "Erro",
        description: "Erro ao processar pagamento. Tente novamente.",
        variant: "destructive"
      });
      setIsProcessing(false);
      return null;
    }
  };

  return {
    processCardEncryption,
    isProcessing
  };
};