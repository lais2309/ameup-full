import { validateScenario } from './taxValidationUtils';

/**
 * Teste para validar o cenário do usuário:
 * 10 pessoas × R$220 base = R$2.200 → Com 7% taxa = R$2.354
 */
export const testUserScenario = () => {
  console.log('🧪 [Test] Validando cenário do usuário...');
  
  const guests = 10;
  const basePricePerPerson = 220;
  const expectedBaseTotal = 2200; // 10 × 220
  const expectedTotalWithTax = 2354; // 2200 × 1.07
  const platformTax = 7;
  
  // Teste 1: Cálculo básico
  const isValidBasic = validateScenario(guests, basePricePerPerson, expectedTotalWithTax, platformTax);
  
  // Teste 2: Validação manual
  const calculatedBase = guests * basePricePerPerson;
  const calculatedWithTax = calculatedBase * (1 + platformTax / 100);
  
  console.log('🧪 [Test Results]:', {
    scenario: 'User Scenario - 10 pessoas × R$220',
    baseCalculation: {
      guests,
      pricePerPerson: `R$ ${basePricePerPerson}`,
      expectedBase: `R$ ${expectedBaseTotal}`,
      calculatedBase: `R$ ${calculatedBase}`,
      baseMatches: calculatedBase === expectedBaseTotal
    },
    taxCalculation: {
      taxRate: `${platformTax}%`,
      expectedWithTax: `R$ ${expectedTotalWithTax}`,
      calculatedWithTax: `R$ ${calculatedWithTax}`,
      taxMatches: Math.abs(calculatedWithTax - expectedTotalWithTax) < 0.01
    },
    overallValid: isValidBasic
  });
  
  return {
    isValid: isValidBasic,
    calculatedTotal: calculatedWithTax,
    expectedTotal: expectedTotalWithTax
  };
};

// Execute o teste quando o módulo for importado
if (typeof window !== 'undefined') {
  // Executar apenas no browser, não no server
  setTimeout(() => {
    testUserScenario();
  }, 1000);
}