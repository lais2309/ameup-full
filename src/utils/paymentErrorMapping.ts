import { supabase } from '@/integrations/supabase/client';

interface PaymentError {
  code: string;
  message: string;
  custom_message: string;
  http_status: number;
}

// Cache para evitar múltiplas consultas desnecessárias
let errorMappingCache: Record<string, string> | null = null;

/**
 * Busca mensagens de erro customizadas da tabela payment_api_errors
 */
export const fetchErrorMappings = async (): Promise<Record<string, string>> => {
  if (errorMappingCache) {
    return errorMappingCache;
  }

  try {
    const { data, error } = await supabase
      .from('payment_api_errors')
      .select('code, custom_message');

    if (error) {
      console.error('Error fetching payment error mappings:', error);
      return {};
    }

    // Converter array para objeto para busca rápida
    const mapping: Record<string, string> = {};
    data?.forEach((item: { code: string; custom_message: string }) => {
      mapping[item.code] = item.custom_message;
    });

    errorMappingCache = mapping;
    return mapping;
  } catch (error) {
    console.error('Error in fetchErrorMappings:', error);
    return {};
  }
};

/**
 * Processa erros do PagSeguro.encryptCard e retorna mensagens customizadas
 */
export const processEncryptionErrors = async (errors: any[]): Promise<string[]> => {
  if (!errors || errors.length === 0) {
    return [];
  }

  console.log('pagbank | Processing encryption errors:', errors);

  const errorMappings = await fetchErrorMappings();
  const customMessages: string[] = [];

  for (const error of errors) {
    let errorCode: string;

    // Determinar o código do erro (pode ser string ou objeto)
    if (typeof error === 'string') {
      errorCode = error;
    } else if (error && typeof error === 'object' && error.code) {
      errorCode = error.code;
    } else if (error && typeof error === 'object' && error.message) {
      // Tentar extrair código da mensagem se disponível
      errorCode = error.message;
    } else {
      console.warn('pagbank | Unknown error format:', error);
      continue;
    }

    console.log('pagbank | Processing error code:', errorCode);

    // Buscar mensagem customizada
    const customMessage = errorMappings[errorCode];
    
    if (customMessage) {
      customMessages.push(customMessage);
      console.log('pagbank | Mapped error:', errorCode, '->', customMessage);
    } else {
      // Fallback para códigos não mapeados
      console.warn('pagbank | Unmapped error code:', errorCode);
      customMessages.push(`Erro de validação: ${errorCode}`);
    }
  }

  return customMessages;
};

/**
 * Retorna uma mensagem de erro customizada para um código específico
 */
export const getCustomErrorMessage = async (errorCode: string): Promise<string> => {
  const errorMappings = await fetchErrorMappings();
  return errorMappings[errorCode] || `Erro de validação: ${errorCode}`;
};

/**
 * Processa erros específicos da API PIX e retorna mensagem customizada
 */
export const processPixApiError = async (errorCode: string | null): Promise<string> => {
  if (!errorCode) {
    return 'Erro no processamento do pagamento PIX. Tente novamente.';
  }

  console.log('pagbank | Processing PIX API error code:', errorCode);

  const errorMappings = await fetchErrorMappings();
  const customMessage = errorMappings[errorCode];
  
  if (customMessage) {
    console.log('pagbank | Mapped PIX error:', errorCode, '->', customMessage);
    return customMessage;
  } else {
    console.warn('pagbank | Unmapped PIX error code:', errorCode);
    return `Erro no pagamento PIX: ${errorCode}. Entre em contato com o suporte.`;
  }
};