
import { SupplierOption } from "../../types/supplierTypes";
import { 
  calculateProductPriceWithRanges, 
  getProductPricingInfo,
  findPriceRangeForGuests,
  PricingRangeData 
} from "../pricingRangeUtils";

interface PriceRange {
  minGuests: number;
  maxGuests: number;
  pricePerPerson: number;
}

export const calculateSupplierPrice = (
  supplier: SupplierOption,
  guestCount: number,
  eventData: any,
  platformTax?: number
): number => {
  console.log('🔍 [calculateSupplierPrice] Input:', { 
    supplierId: supplier.id, 
    name: supplier.name, 
    guestCount,
    platformTax,
    hasSpecialPricing: !!supplier.specialPricing || !!(supplier.products && supplier.products[0]?.special_price)
  });

  // Primeiro, tentar calcular usando special pricing (ranges)
  if (supplier.products && supplier.products.length > 0) {
    const product = supplier.products[0];
    const calculatedPrice = calculateProductPriceWithRanges(product, guestCount, platformTax);
    
    // Se calculou um preço válido usando as faixas, retornar (JÁ COM TAXA APLICADA)
    if (calculatedPrice > 0) {
      console.log('🔍 [calculateSupplierPrice] Range-based price with tax:', calculatedPrice);
      return calculatedPrice;
    }
  }
  
  // Calcular preço base (fallback tradicional)
  const basePrice = supplier.basePrice || 0;
  const pricePerPerson = supplier.pricePerPerson || supplier.price || 0;
  let totalPrice = basePrice + (pricePerPerson * guestCount);
  
  console.log('🔍 [calculateSupplierPrice] Traditional calculation:', {
    basePrice,
    pricePerPerson,
    totalBeforeTax: totalPrice
  });

  // SEMPRE aplicar taxa da plataforma se fornecida (para fornecedores sem ranges)
  if (platformTax && platformTax > 0) {
    totalPrice = totalPrice * (1 + platformTax / 100);
    console.log('🔍 [calculateSupplierPrice] Applied platform tax:', { 
      originalPrice: basePrice + (pricePerPerson * guestCount), 
      finalPrice: totalPrice,
      taxRate: platformTax
    });
  }

  return Math.max(totalPrice, 0);
};

export const calculatePricePerPerson = (
  supplier: SupplierOption,
  guestCount: number,
  platformTax?: number
): number => {
  let pricePerPerson = 0;
  
  // Se o fornecedor tem produtos com precificação especial
  if (supplier.products && supplier.products.length > 0) {
    const product = supplier.products[0];
    const pricingInfo = getProductPricingInfo(product);
    
    if (pricingInfo.hasPricingRanges && product.special_price) {
      let priceRanges: PricingRangeData[] = [];
      
      if (Array.isArray(product.special_price)) {
        priceRanges = product.special_price;
      } else if (typeof product.special_price === 'object') {
        priceRanges = [product.special_price];
      }
      
      const matchingRange = findPriceRangeForGuests(priceRanges, guestCount);
      
      if (matchingRange) {
        pricePerPerson = matchingRange.pricePerPerson;
      } else {
        // Fallback para a última faixa disponível
        const sortedRanges = priceRanges.sort((a, b) => a.minGuests - b.minGuests);
        const lastRange = sortedRanges[sortedRanges.length - 1];
        if (lastRange) {
          pricePerPerson = lastRange.pricePerPerson;
        }
      }
    }
  }
  
  // Fallback para preço normal por pessoa se não calculou ainda
  if (pricePerPerson === 0) {
    pricePerPerson = supplier.pricePerPerson || supplier.price || 0;
  }
  
  // Aplicar taxa da plataforma se fornecida
  if (platformTax && platformTax > 0) {
    pricePerPerson = pricePerPerson * (1 + platformTax / 100);
  }
  
  return pricePerPerson;
};

const calculateSpecialPrice = (priceRanges: PriceRange[], guestCount: number): number => {
  // Encontrar a faixa de preço adequada para o número de convidados
  const applicableRange = priceRanges.find(range => 
    guestCount >= range.minGuests && guestCount <= range.maxGuests
  );
  
  if (applicableRange) {
    return applicableRange.pricePerPerson * guestCount;
  }
  
  // Se não encontrou uma faixa adequada, usar a última faixa disponível
  const lastRange = priceRanges[priceRanges.length - 1];
  return lastRange ? lastRange.pricePerPerson * guestCount : 0;
};

export const calculateTotalCost = (
  selectedSuppliers: { [key: string]: SupplierOption | null },
  guestCount: number,
  eventData: any
): number => {
  let total = 0;
  
  Object.values(selectedSuppliers).forEach(supplier => {
    if (supplier) {
      total += calculateSupplierPrice(supplier, guestCount, eventData);
    }
  });
  
  return total;
};

export const isOverBudget = (
  totalCost: number,
  budget: number
): boolean => {
  return totalCost > budget;
};

export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(price);
};

export const getSupplierWithCalculatedPrice = (
  supplier: any,
  guestCount: number,
  eventData: any,
  platformTax?: number
): SupplierOption => {
  const basePrice = supplier.price || supplier.basePrice || 0;
  const pricePerPerson = calculatePricePerPerson(supplier, guestCount, platformTax);
  const totalPrice = calculateSupplierPrice(supplier, guestCount, eventData, platformTax);
  
  return {
    id: supplier.id,
    name: supplier.name,
    description: supplier.description,
    basePrice: basePrice,
    pricePerPerson: pricePerPerson,
    totalPrice: totalPrice,
    price: supplier.price || basePrice,
    category: supplier.category,
    imageUrl: supplier.imageUrl,
    rating: supplier.rating,
    logoUrl: supplier.logoUrl,
    isPopular: supplier.isPopular || false,
    products: supplier.products || []
  };
};
