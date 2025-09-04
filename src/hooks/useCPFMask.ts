import { useState, useCallback } from 'react';

export const useCPFMask = (initialValue: string = '') => {
  const [value, setValue] = useState(initialValue);

  const formatCPF = useCallback((cpf: string): string => {
    // Remove tudo que não é dígito
    const digitsOnly = cpf.replace(/\D/g, '');
    
    // Aplica a máscara progressivamente
    if (digitsOnly.length <= 3) {
      return digitsOnly;
    } else if (digitsOnly.length <= 6) {
      return `${digitsOnly.slice(0, 3)}.${digitsOnly.slice(3)}`;
    } else if (digitsOnly.length <= 9) {
      return `${digitsOnly.slice(0, 3)}.${digitsOnly.slice(3, 6)}.${digitsOnly.slice(6)}`;
    } else {
      return `${digitsOnly.slice(0, 3)}.${digitsOnly.slice(3, 6)}.${digitsOnly.slice(6, 9)}-${digitsOnly.slice(9, 11)}`;
    }
  }, []);

  const validateCPF = useCallback((cpf: string): boolean => {
    const digitsOnly = cpf.replace(/\D/g, '');
    
    // CPF deve ter exatamente 11 dígitos
    if (digitsOnly.length !== 11) {
      return false;
    }

    // Verifica se todos os dígitos são iguais
    if (/^(\d)\1{10}$/.test(digitsOnly)) {
      return false;
    }

    // Validação do primeiro dígito verificador
    let soma = 0;
    for (let i = 0; i < 9; i++) {
      soma += parseInt(digitsOnly[i]) * (10 - i);
    }
    
    let resto = soma % 11;
    let digito1 = resto < 2 ? 0 : 11 - resto;
    
    if (parseInt(digitsOnly[9]) !== digito1) {
      return false;
    }

    // Validação do segundo dígito verificador
    soma = 0;
    for (let i = 0; i < 10; i++) {
      soma += parseInt(digitsOnly[i]) * (11 - i);
    }
    
    resto = soma % 11;
    let digito2 = resto < 2 ? 0 : 11 - resto;
    
    return parseInt(digitsOnly[10]) === digito2;
  }, []);

  const handleChange = useCallback((inputValue: string) => {
    const formatted = formatCPF(inputValue);
    setValue(formatted);
    return formatted;
  }, [formatCPF]);

  const getValidationStatus = useCallback(() => {
    if (!value) return null;
    const digitsOnly = value.replace(/\D/g, '');
    
    if (digitsOnly.length < 11) {
      return { isValid: false, message: 'CPF incompleto' };
    }
    
    const isValid = validateCPF(value);
    return {
      isValid,
      message: isValid ? 'CPF válido' : 'CPF inválido'
    };
  }, [value, validateCPF]);

  return {
    value,
    setValue,
    handleChange,
    formatCPF,
    validateCPF,
    getValidationStatus,
    isComplete: value.replace(/\D/g, '').length === 11
  };
};