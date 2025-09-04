
import { useState, useCallback } from 'react';

export const useCNPJMask = (initialValue: string = '') => {
  const [value, setValue] = useState(initialValue);

  const formatCNPJ = useCallback((cnpj: string): string => {
    // Remove tudo que não é dígito
    const digitsOnly = cnpj.replace(/\D/g, '');
    
    // Aplica a máscara progressivamente
    if (digitsOnly.length <= 2) {
      return digitsOnly;
    } else if (digitsOnly.length <= 5) {
      return `${digitsOnly.slice(0, 2)}.${digitsOnly.slice(2)}`;
    } else if (digitsOnly.length <= 8) {
      return `${digitsOnly.slice(0, 2)}.${digitsOnly.slice(2, 5)}.${digitsOnly.slice(5)}`;
    } else if (digitsOnly.length <= 12) {
      return `${digitsOnly.slice(0, 2)}.${digitsOnly.slice(2, 5)}.${digitsOnly.slice(5, 8)}/${digitsOnly.slice(8)}`;
    } else {
      return `${digitsOnly.slice(0, 2)}.${digitsOnly.slice(2, 5)}.${digitsOnly.slice(5, 8)}/${digitsOnly.slice(8, 12)}-${digitsOnly.slice(12, 14)}`;
    }
  }, []);

  const validateCNPJ = useCallback((cnpj: string): boolean => {
    const digitsOnly = cnpj.replace(/\D/g, '');
    
    // CNPJ deve ter exatamente 14 dígitos
    if (digitsOnly.length !== 14) {
      return false;
    }

    // Verifica se todos os dígitos são iguais
    if (/^(\d)\1{13}$/.test(digitsOnly)) {
      return false;
    }

    // Validação do primeiro dígito verificador
    let soma = 0;
    let peso = 5;
    
    for (let i = 0; i < 12; i++) {
      soma += parseInt(digitsOnly[i]) * peso;
      peso = peso === 2 ? 9 : peso - 1;
    }
    
    let resto = soma % 11;
    let digito1 = resto < 2 ? 0 : 11 - resto;
    
    if (parseInt(digitsOnly[12]) !== digito1) {
      return false;
    }

    // Validação do segundo dígito verificador
    soma = 0;
    peso = 6;
    
    for (let i = 0; i < 13; i++) {
      soma += parseInt(digitsOnly[i]) * peso;
      peso = peso === 2 ? 9 : peso - 1;
    }
    
    resto = soma % 11;
    let digito2 = resto < 2 ? 0 : 11 - resto;
    
    return parseInt(digitsOnly[13]) === digito2;
  }, []);

  const handleChange = useCallback((inputValue: string) => {
    const formatted = formatCNPJ(inputValue);
    setValue(formatted);
    return formatted;
  }, [formatCNPJ]);

  const getValidationStatus = useCallback(() => {
    if (!value) return null;
    const digitsOnly = value.replace(/\D/g, '');
    
    if (digitsOnly.length < 14) {
      return { isValid: false, message: 'CNPJ incompleto' };
    }
    
    const isValid = validateCNPJ(value);
    return {
      isValid,
      message: isValid ? 'CNPJ válido' : 'CNPJ inválido'
    };
  }, [value, validateCNPJ]);

  return {
    value,
    setValue,
    handleChange,
    formatCNPJ,
    validateCNPJ,
    getValidationStatus,
    isComplete: value.replace(/\D/g, '').length === 14
  };
};
