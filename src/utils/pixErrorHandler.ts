/**
 * Mapeamento específico de erros PIX do PagBank
 * Resolve o problema do erro 4002 "Unmapped PIX error code"
 */

interface PixErrorMapping {
  [key: string]: {
    message: string;
    solution: string;
    technical: string;
  };
}

/**
 * Mapeamento completo de erros PIX do PagBank
 */
export const PIX_ERROR_MAPPINGS: PixErrorMapping = {
  '4002': {
    message: 'Erro na configuração dos dados de pagamento',
    solution: 'Verifique os dados do fornecedor e tente novamente',
    technical: 'Account ID inválido ou configuração de split incorreta'
  },
  '4001': {
    message: 'Dados do cliente inválidos',
    solution: 'Verifique CPF/CNPJ e dados pessoais',
    technical: 'Customer data validation failed'
  },
  '4003': {
    message: 'Valor do pagamento inválido',
    solution: 'Verifique o valor total do pedido',
    technical: 'Invalid amount value'
  },
  '4004': {
    message: 'Erro na configuração de split',
    solution: 'Problema na divisão de pagamento entre fornecedores',
    technical: 'Split configuration error'
  },
  '4005': {
    message: 'Conta de recebimento inválida',
    solution: 'Verifique os dados bancários do fornecedor',
    technical: 'Invalid receiver account'
  },
  '5001': {
    message: 'Erro interno do servidor de pagamento',
    solution: 'Tente novamente em alguns minutos',
    technical: 'PagBank internal server error'
  },
  '5002': {
    message: 'Serviço temporariamente indisponível',
    solution: 'Aguarde alguns minutos e tente novamente',
    technical: 'Service temporarily unavailable'
  },
  '40001': {
    message: 'Token de autenticação inválido',
    solution: 'Erro de configuração - contate o suporte',
    technical: 'Invalid authentication token'
  },
  '40003': {
    message: 'Dados obrigatórios ausentes',
    solution: 'Verifique se todos os campos foram preenchidos',
    technical: 'Required fields missing'
  }
};

/**
 * Extrai código de erro de diferentes formatos de resposta
 */
export const extractErrorCode = (error: any): string | null => {
  // Formato 1: { code: "4002" }
  if (error?.code) {
    return error.code.toString();
  }
  
  // Formato 2: { error_messages: [{ code: "4002" }] }
  if (error?.error_messages && Array.isArray(error.error_messages)) {
    const firstError = error.error_messages[0];
    if (firstError?.code) {
      return firstError.code.toString();
    }
  }
  
  // Formato 3: { errors: [{ code: "4002" }] }
  if (error?.errors && Array.isArray(error.errors)) {
    const firstError = error.errors[0];
    if (firstError?.code) {
      return firstError.code.toString();
    }
  }
  
  // Formato 4: String com código
  if (typeof error === 'string' && error.includes('4002')) {
    const match = error.match(/(\d{4,5})/);
    return match ? match[1] : null;
  }
  
  // Formato 5: Mensagem de erro com código
  if (error?.message && typeof error.message === 'string') {
    const match = error.message.match(/(\d{4,5})/);
    return match ? match[1] : null;
  }
  
  return null;
};

/**
 * Processa erro PIX e retorna mensagem amigável
 */
export const processPixError = (error: any): {
  userMessage: string;
  technicalMessage: string;
  errorCode: string | null;
  shouldRetry: boolean;
} => {
  const errorCode = extractErrorCode(error);
  
  console.log('🔍 [PIX Error Handler] Processing error:', {
    originalError: error,
    extractedCode: errorCode,
    errorType: typeof error
  });
  
  if (errorCode && PIX_ERROR_MAPPINGS[errorCode]) {
    const mapping = PIX_ERROR_MAPPINGS[errorCode];
    
    return {
      userMessage: mapping.message,
      technicalMessage: `${mapping.technical} (Código: ${errorCode})`,
      errorCode,
      shouldRetry: ['5001', '5002'].includes(errorCode) // Erros de servidor podem ser tentados novamente
    };
  }
  
  // Erro não mapeado
  const fallbackMessage = errorCode 
    ? `Erro de pagamento PIX (Código: ${errorCode})`
    : 'Erro desconhecido no pagamento PIX';
    
  return {
    userMessage: fallbackMessage,
    technicalMessage: `Unmapped PIX error: ${JSON.stringify(error)}`,
    errorCode,
    shouldRetry: false
  };
};

/**
 * Valida dados antes de enviar para PagBank (prevenção)
 */
export const validatePixData = (orderData: any): {
  isValid: boolean;
  errors: string[];
} => {
  const errors: string[] = [];
  
  // Validar customer
  if (!orderData.customer?.tax_id) {
    errors.push('CPF/CNPJ é obrigatório');
  }
  
  if (!orderData.customer?.name) {
    errors.push('Nome do cliente é obrigatório');
  }
  
  if (!orderData.customer?.email) {
    errors.push('Email do cliente é obrigatório');
  }
  
  // Validar QR codes
  if (!orderData.qr_codes || orderData.qr_codes.length === 0) {
    errors.push('QR Code não configurado');
  } else {
    const qrCode = orderData.qr_codes[0];
    
    if (!qrCode.amount?.value || qrCode.amount.value <= 0) {
      errors.push('Valor do PIX inválido');
    }
    
    // Validar splits
    if (qrCode.splits?.receivers) {
      qrCode.splits.receivers.forEach((receiver: any, index: number) => {
        if (!receiver.account?.id) {
          errors.push(`Receiver ${index + 1}: Account ID ausente`);
        } else if (!receiver.account.id.match(/^ACCO_[A-F0-9-]{36}$/i)) {
          errors.push(`Receiver ${index + 1}: Account ID inválido`);
        }
        
        if (!receiver.amount?.value || receiver.amount.value <= 0) {
          errors.push(`Receiver ${index + 1}: Valor inválido`);
        }
      });
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Log detalhado para debug do erro 4002
 */
export const logPixErrorDebug = (error: any, orderData: any): void => {
  console.group('🚨 [PIX Error Debug] Erro 4002 Detectado');
  
  console.log('📄 Dados do Pedido:', {
    referenceId: orderData?.reference_id,
    customerTaxId: orderData?.customer?.tax_id,
    customerName: orderData?.customer?.name,
    qrCodesCount: orderData?.qr_codes?.length || 0,
    receiversCount: orderData?.qr_codes?.[0]?.splits?.receivers?.length || 0
  });
  
  console.log('🎯 Receivers Details:', 
    orderData?.qr_codes?.[0]?.splits?.receivers?.map((r: any, i: number) => ({
      index: i + 1,
      accountId: r.account?.id,
      amount: r.amount?.value,
      reason: r.reason,
      hasCustody: !!r.configurations?.custody,
      custodyPercentage: r.configurations?.custody?.percentage
    }))
  );
  
  console.log('❌ Erro Original:', error);
  
  const validation = validatePixData(orderData);
  console.log('✅ Validação:', validation);
  
  console.groupEnd();
};
