/**
 * Utilitários para validação e debug de aplicação de taxa da plataforma
 */

export const validateTaxApplication = (
  originalPrice: number, 
  taxedPrice: number, 
  expectedTaxRate: number,
  context: string = ''
): boolean => {
  const expectedTaxedPrice = originalPrice * (1 + expectedTaxRate / 100);
  const isValid = Math.abs(taxedPrice - expectedTaxedPrice) < 0.01; // Allow for rounding differences
  
  if (!isValid) {
    console.error(`🚨 [Tax Validation Error] ${context}:`, {
      originalPrice,
      taxedPrice,
      expectedTaxedPrice,
      expectedTaxRate,
      difference: Math.abs(taxedPrice - expectedTaxedPrice)
    });
  } else {
    console.log(`✅ [Tax Validation Success] ${context}:`, {
      originalPrice,
      taxedPrice,
      taxRate: expectedTaxRate
    });
  }
  
  return isValid;
};

export const logTaxCalculation = (
  description: string,
  originalValue: number,
  taxedValue: number,
  taxRate: number
) => {
  console.log(`💰 [Tax Calculation] ${description}:`, {
    original: `R$ ${originalValue.toFixed(2)}`,
    taxed: `R$ ${taxedValue.toFixed(2)}`,
    taxRate: `${taxRate}%`,
    difference: `R$ ${(taxedValue - originalValue).toFixed(2)}`
  });
};

export const validateScenario = (
  guests: number,
  pricePerPerson: number,
  expectedTotal: number,
  taxRate: number = 7
) => {
  const baseTotal = guests * pricePerPerson;
  const totalWithTax = baseTotal * (1 + taxRate / 100);
  
  console.log(`🧮 [Scenario Validation]:`, {
    guests,
    pricePerPerson: `R$ ${pricePerPerson.toFixed(2)}`,
    baseTotal: `R$ ${baseTotal.toFixed(2)}`,
    totalWithTax: `R$ ${totalWithTax.toFixed(2)}`,
    expectedTotal: `R$ ${expectedTotal.toFixed(2)}`,
    matches: Math.abs(totalWithTax - expectedTotal) < 0.01
  });
  
  return Math.abs(totalWithTax - expectedTotal) < 0.01;
};