/**
 * Validador para dados do PagBank
 * Ajuda a identificar problemas antes de enviar para a API
 */

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Valida CPF/CNPJ
 */
export const validateTaxId = (taxId: string): boolean => {
  const cleanTaxId = taxId.replace(/\D/g, '');
  
  if (cleanTaxId.length === 11) {
    // Validação básica de CPF
    return /^\d{11}$/.test(cleanTaxId) && cleanTaxId !== '00000000000';
  } else if (cleanTaxId.length === 14) {
    // Validação básica de CNPJ
    return /^\d{14}$/.test(cleanTaxId) && cleanTaxId !== '00000000000000';
  }
  
  return false;
};

/**
 * Valida telefone
 */
export const validatePhone = (phone: string): boolean => {
  const cleanPhone = phone.replace(/\D/g, '');
  // Deve ter 10 ou 11 dígitos (com ou sem 9 extra)
  return cleanPhone.length >= 10 && cleanPhone.length <= 11;
};

/**
 * Valida account ID do PagBank
 */
export const validateAccountId = (accountId: string): boolean => {
  // Account ID deve seguir formato: ACCO_XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX
  return /^ACCO_[A-F0-9]{8}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{12}$/i.test(accountId);
};

/**
 * Valida valor monetário
 */
export const validateAmount = (amount: number): boolean => {
  return amount > 0 && amount <= 999999999; // Máximo ~10 milhões
};

/**
 * Valida data de custódia
 */
export const validateCustodyDate = (date: string): boolean => {
  try {
    const custodyDate = new Date(date);
    const now = new Date();
    // Data deve ser no futuro
    return custodyDate > now;
  } catch {
    return false;
  }
};

/**
 * Valida receivers (splits)
 */
export const validateReceivers = (receivers: any[]): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Array.isArray(receivers) || receivers.length === 0) {
    errors.push('Nenhum receiver encontrado');
    return { isValid: false, errors, warnings };
  }

  receivers.forEach((receiver, index) => {
    // Validar account ID
    if (!receiver.account?.id) {
      errors.push(`Receiver ${index + 1}: Account ID ausente`);
    } else if (!validateAccountId(receiver.account.id)) {
      errors.push(`Receiver ${index + 1}: Account ID inválido: ${receiver.account.id}`);
    }

    // Validar amount
    if (!receiver.amount?.value) {
      errors.push(`Receiver ${index + 1}: Valor ausente`);
    } else if (!validateAmount(receiver.amount.value)) {
      errors.push(`Receiver ${index + 1}: Valor inválido: ${receiver.amount.value}`);
    }

    // Validar reason
    if (!receiver.reason || receiver.reason.length > 100) {
      warnings.push(`Receiver ${index + 1}: Reason muito longo ou ausente`);
    }

    // Validar configurações de custódia
    if (receiver.configurations?.custody) {
      const custody = receiver.configurations.custody;
      
      if (custody.percentage && (custody.percentage < 1 || custody.percentage > 100)) {
        errors.push(`Receiver ${index + 1}: Percentage de custódia inválido: ${custody.percentage}`);
      }

      if (custody.release?.scheduled && !validateCustodyDate(custody.release.scheduled)) {
        errors.push(`Receiver ${index + 1}: Data de liberação inválida: ${custody.release.scheduled}`);
      }
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
};

/**
 * Valida dados do cliente
 */
export const validateCustomer = (customer: any): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Nome
  if (!customer.name || customer.name.length < 2) {
    errors.push('Nome do cliente inválido');
  }

  // Email
  if (!customer.email || !/\S+@\S+\.\S+/.test(customer.email)) {
    errors.push('Email do cliente inválido');
  }

  // Tax ID
  if (!customer.tax_id || !validateTaxId(customer.tax_id)) {
    errors.push(`CPF/CNPJ inválido: ${customer.tax_id}`);
  }

  // Telefones
  if (!customer.phones || !Array.isArray(customer.phones) || customer.phones.length === 0) {
    errors.push('Nenhum telefone fornecido');
  } else {
    customer.phones.forEach((phone: any, index: number) => {
      if (!phone.number || !validatePhone(phone.area + phone.number)) {
        errors.push(`Telefone ${index + 1} inválido: ${phone.area}${phone.number}`);
      }
    });
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
};

/**
 * Valida itens do pedido
 */
export const validateItems = (items: any[]): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Array.isArray(items) || items.length === 0) {
    errors.push('Nenhum item encontrado');
    return { isValid: false, errors, warnings };
  }

  items.forEach((item, index) => {
    if (!item.name || item.name.length > 100) {
      errors.push(`Item ${index + 1}: Nome inválido ou muito longo`);
    }

    if (!item.quantity || item.quantity < 1) {
      errors.push(`Item ${index + 1}: Quantidade inválida: ${item.quantity}`);
    }

    if (!item.unit_amount || !validateAmount(item.unit_amount)) {
      errors.push(`Item ${index + 1}: Valor unitário inválido: ${item.unit_amount}`);
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
};

/**
 * Validação completa do pedido PagBank
 */
export const validatePagBankOrder = (orderData: any): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  console.log('🔍 [PagBank Validator] Validating order data:', {
    hasCustomer: !!orderData.customer,
    hasItems: !!orderData.items,
    hasQrCodes: !!orderData.qr_codes,
    itemsCount: orderData.items?.length || 0,
    qrCodesCount: orderData.qr_codes?.length || 0
  });

  // Validar cliente
  if (orderData.customer) {
    const customerValidation = validateCustomer(orderData.customer);
    errors.push(...customerValidation.errors);
    warnings.push(...customerValidation.warnings);
  } else {
    errors.push('Dados do cliente ausentes');
  }

  // Validar itens
  if (orderData.items) {
    const itemsValidation = validateItems(orderData.items);
    errors.push(...itemsValidation.errors);
    warnings.push(...itemsValidation.warnings);
  } else {
    errors.push('Itens do pedido ausentes');
  }

  // Validar QR codes e splits
  if (orderData.qr_codes && orderData.qr_codes.length > 0) {
    const qrCode = orderData.qr_codes[0];
    
    if (!qrCode.amount?.value || !validateAmount(qrCode.amount.value)) {
      errors.push(`QR Code: Valor inválido: ${qrCode.amount?.value}`);
    }

    if (qrCode.splits?.receivers) {
      const receiversValidation = validateReceivers(qrCode.splits.receivers);
      errors.push(...receiversValidation.errors);
      warnings.push(...receiversValidation.warnings);
    }
  } else {
    errors.push('QR Code ausente');
  }

  const result = {
    isValid: errors.length === 0,
    errors,
    warnings
  };

  console.log('📋 [PagBank Validator] Validation result:', result);
  
  return result;
};

/**
 * Log detalhado dos dados para debug
 */
export const logOrderDataForDebug = (orderData: any): void => {
  console.log('🔍 [Debug] Order Data Structure:');
  console.log('📄 Reference ID:', orderData.reference_id);
  console.log('👤 Customer:', {
    name: orderData.customer?.name,
    email: orderData.customer?.email,
    taxId: orderData.customer?.tax_id,
    phonesCount: orderData.customer?.phones?.length || 0
  });
  console.log('📦 Items:', orderData.items?.map((item: any) => ({
    name: item.name,
    quantity: item.quantity,
    unitAmount: item.unit_amount
  })));
  console.log('💰 QR Codes:', orderData.qr_codes?.map((qr: any) => ({
    amount: qr.amount?.value,
    receiversCount: qr.splits?.receivers?.length || 0,
    method: qr.splits?.method
  })));
  console.log('🎯 Receivers:', orderData.qr_codes?.[0]?.splits?.receivers?.map((receiver: any) => ({
    accountId: receiver.account?.id,
    amount: receiver.amount?.value,
    reason: receiver.reason,
    hasCustody: !!receiver.configurations?.custody
  })));
};