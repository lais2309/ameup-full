/**
 * Utilitários para trabalhar com faixas de preços por convidados
 */

import { PriceRange } from "../types/productTypes";
import { safeParsePrice } from "./priceUtils";

export interface PricingRangeData {
  minGuests: number;
  maxGuests: number;
  pricePerPerson: number;
  basePrice?: number;
  name?: string;
  description?: string;
}

/**
 * Valida a estrutura de uma faixa de preços
 */
export const validatePriceRange = (range: any): boolean => {
  if (!range || typeof range !== 'object') return false;
  
  const { minGuests, maxGuests, pricePerPerson } = range;
  
  // Verificar campos obrigatórios
  if (minGuests === undefined || maxGuests === undefined || pricePerPerson === undefined) {
    return false;
  }
  
  // Verificar tipos e valores
  const min = Number(minGuests);
  const max = Number(maxGuests);
  const price = Number(pricePerPerson);
  
  if (isNaN(min) || isNaN(max) || isNaN(price)) return false;
  if (min <= 0 || max <= 0 || price <= 0) return false;
  if (min > max) return false;
  
  return true;
};

/**
 * Valida um array completo de faixas de preços
 */
export const validatePriceRanges = (ranges: any[]): boolean => {
  if (!Array.isArray(ranges) || ranges.length === 0) return false;
  
  // Validar cada faixa individualmente
  for (const range of ranges) {
    if (!validatePriceRange(range)) return false;
  }
  
  // Verificar se não há sobreposições
  const sortedRanges = ranges.slice().sort((a, b) => a.minGuests - b.minGuests);
  
  for (let i = 1; i < sortedRanges.length; i++) {
    const prev = sortedRanges[i - 1];
    const current = sortedRanges[i];
    
    if (prev.maxGuests >= current.minGuests) {
      console.warn('Sobreposição de faixas detectada:', prev, current);
      return false;
    }
  }
  
  return true;
};

/**
 * Encontra a faixa de preços adequada para um número específico de convidados
 */
export const findPriceRangeForGuests = (
  priceRanges: PricingRangeData[],
  guestCount: number
): PricingRangeData | null => {
  if (!priceRanges || priceRanges.length === 0) return null;
  
  const validRanges = priceRanges.filter(validatePriceRange);
  
  return validRanges.find(range => 
    guestCount >= range.minGuests && guestCount <= range.maxGuests
  ) || null;
};

/**
 * Calcula o preço total baseado na faixa de preços e número de convidados
 */
export const calculatePriceFromRange = (
  priceRange: PricingRangeData,
  guestCount: number
): number => {
  if (!priceRange || !validatePriceRange(priceRange)) return 0;
  
  const basePrice = safeParsePrice(priceRange.basePrice || 0);
  const pricePerPerson = safeParsePrice(priceRange.pricePerPerson);
  
  return basePrice + (pricePerPerson * guestCount);
};

/**
 * Calcula o preço para um produto com faixas especiais
 */
export const calculateProductPriceWithRanges = (
  product: any,
  guestCount: number,
  platformTax?: number
): number => {
  console.log('🔍 [calculateProductPriceWithRanges] Input:', { 
    productId: product?.id, 
    guestCount, 
    platformTax,
    hasSpecialPricing: !!product.special_pricing,
    hasSpecialPrice: !!product.special_price
  });
  
  let pricePerPerson = 0;
  let basePrice = 0;
  
  // Se não tem special_pricing, usar preço padrão
  if (!product.special_pricing || !product.special_price) {
    pricePerPerson = safeParsePrice(product.price || 0);
    console.log('🔍 [calculateProductPriceWithRanges] Usando preço padrão por pessoa:', pricePerPerson);
  } else {
    let priceRanges: PricingRangeData[] = [];
    
    // Tratar special_price como array ou objeto
    if (Array.isArray(product.special_price)) {
      priceRanges = product.special_price;
    } else if (typeof product.special_price === 'object') {
      priceRanges = [product.special_price];
    }
    
    console.log('🔍 [calculateProductPriceWithRanges] Price ranges:', priceRanges);
    
    // Encontrar faixa adequada
    const matchingRange = findPriceRangeForGuests(priceRanges, guestCount);
    
    if (matchingRange) {
      pricePerPerson = safeParsePrice(matchingRange.pricePerPerson);
      basePrice = safeParsePrice(matchingRange.basePrice || 0);
      console.log('🔍 [calculateProductPriceWithRanges] Usando faixa:', matchingRange, 'preço por pessoa:', pricePerPerson, 'preço base:', basePrice);
    } else {
      // Fallback para preço padrão se não encontrar faixa
      pricePerPerson = safeParsePrice(product.price || 0);
      console.log('🔍 [calculateProductPriceWithRanges] Faixa não encontrada, usando preço padrão por pessoa:', pricePerPerson);
    }
  }
  
  // Aplicar taxa da plataforma no preço por pessoa PRIMEIRO
  if (platformTax && platformTax > 0) {
    const pricePerPersonWithTax = pricePerPerson * (1 + platformTax / 100);
    // Arredondar para 2 casas decimais para evitar problemas de precisão
    const roundedPricePerPersonWithTax = Math.round(pricePerPersonWithTax * 100) / 100;
    
    // Calcular o total multiplicando pelo número de convidados
    const finalPrice = basePrice + (roundedPricePerPersonWithTax * guestCount);
    
    console.log('🔍 [calculateProductPriceWithRanges] Aplicando taxa por pessoa primeiro:', { 
      pricePerPerson, 
      platformTax,
      pricePerPersonWithTax,
      roundedPricePerPersonWithTax,
      guestCount,
      basePrice,
      finalPrice 
    });
    
    return finalPrice;
  }
  
  // Se não tem taxa, calcular normalmente
  const finalPrice = basePrice + (pricePerPerson * guestCount);
  console.log('🔍 [calculateProductPriceWithRanges] Preço final sem taxa:', finalPrice);
  return finalPrice;
};

/**
 * Obtém informações sobre as faixas de preços de um produto
 */
export const getProductPricingInfo = (product: any): {
  hasPricingRanges: boolean;
  minGuestsSupported: number | null;
  maxGuestsSupported: number | null;
  rangeCount: number;
  pricingType: 'flat_rate' | 'range_based' | 'custom';
} => {
  const hasPricingRanges = Boolean(product.special_pricing && product.special_price);
  
  if (!hasPricingRanges) {
    return {
      hasPricingRanges: false,
      minGuestsSupported: null,
      maxGuestsSupported: null,
      rangeCount: 0,
      pricingType: 'flat_rate'
    };
  }
  
  let priceRanges: PricingRangeData[] = [];
  
  if (Array.isArray(product.special_price)) {
    priceRanges = product.special_price.filter(validatePriceRange);
  } else if (typeof product.special_price === 'object' && validatePriceRange(product.special_price)) {
    priceRanges = [product.special_price];
  }
  
  if (priceRanges.length === 0) {
    return {
      hasPricingRanges: false,
      minGuestsSupported: null,
      maxGuestsSupported: null,
      rangeCount: 0,
      pricingType: 'flat_rate'
    };
  }
  
  const minGuestsSupported = Math.min(...priceRanges.map(r => r.minGuests));
  const maxGuestsSupported = Math.max(...priceRanges.map(r => r.maxGuests));
  
  return {
    hasPricingRanges: true,
    minGuestsSupported,
    maxGuestsSupported,
    rangeCount: priceRanges.length,
    pricingType: priceRanges.length === 1 ? 'custom' : 'range_based'
  };
};

/**
 * Gera faixas de preços padrão baseadas em um preço base
 */
export const generateDefaultPriceRanges = (basePrice: number): PricingRangeData[] => {
  const pricePerPerson = basePrice * 0.1; // 10% do preço base por pessoa
  
  return [
    { minGuests: 1, maxGuests: 10, pricePerPerson: pricePerPerson * 1.5, basePrice },
    { minGuests: 11, maxGuests: 30, pricePerPerson: pricePerPerson * 1.2, basePrice },
    { minGuests: 31, maxGuests: 50, pricePerPerson, basePrice },
    { minGuests: 51, maxGuests: 100, pricePerPerson: pricePerPerson * 0.8, basePrice },
    { minGuests: 101, maxGuests: 200, pricePerPerson: pricePerPerson * 0.6, basePrice }
  ];
};

/**
 * Busca produtos que atendem a uma faixa específica de convidados
 */
export const findProductsForGuestRange = (
  products: any[],
  minGuests: number,
  maxGuests: number
): any[] => {
  return products.filter(product => {
    const pricingInfo = getProductPricingInfo(product);
    
    if (!pricingInfo.hasPricingRanges) {
      // Produtos sem faixas específicas atendem qualquer quantidade
      return true;
    }
    
    // Verificar se há sobreposição com a faixa desejada
    return (
      pricingInfo.minGuestsSupported !== null &&
      pricingInfo.maxGuestsSupported !== null &&
      pricingInfo.minGuestsSupported <= maxGuests &&
      pricingInfo.maxGuestsSupported >= minGuests
    );
  });
};

/**
 * Converte faixas de preços para formato de exibição
 */
export const formatPriceRangesForDisplay = (
  priceRanges: PricingRangeData[]
): string[] => {
  if (!priceRanges || priceRanges.length === 0) return [];
  
  return priceRanges
    .filter(validatePriceRange)
    .sort((a, b) => a.minGuests - b.minGuests)
    .map(range => {
      const priceFormatted = new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
      }).format(range.pricePerPerson);
      
      if (range.minGuests === range.maxGuests) {
        return `${range.minGuests} convidados: ${priceFormatted}/pessoa`;
      } else {
        return `${range.minGuests}-${range.maxGuests} convidados: ${priceFormatted}/pessoa`;
      }
    });
};