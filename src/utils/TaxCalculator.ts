import { useTaxCheckout } from "@/hooks/useTaxCheckout";

export type PaymentMethod = "pix" | "credit";

export interface TaxCalculationResult {
  taxRate: number;
  taxAmount: number;
  totalWithTax: number;
  isUsingPlatformTax: boolean;
}

export class TaxCalculator {
  private platformTax: number;
  private getTaxByInstallment: (installmentId: number, cardBrand: string) => number;

  constructor(platformTax: number, getTaxByInstallment: (installmentId: number, cardBrand: string) => number) {
    this.platformTax = platformTax;
    this.getTaxByInstallment = getTaxByInstallment;
  }

  /**
   * Calcula a taxa baseada no método de pagamento e parcelas
   */
  calculateTax(
    subtotal: number,
    paymentMethod: PaymentMethod,
    installments?: number,
    cardBrand?: string
  ): TaxCalculationResult {
    let taxRate: number;
    let isUsingPlatformTax = true;

    // Determinar qual taxa usar baseado nas regras
    if (paymentMethod === "pix" || (paymentMethod === "credit" && installments && installments <= 3)) {
      // PIX ou cartão 1-3x: usar taxa da plataforma
      taxRate = this.platformTax;
      isUsingPlatformTax = true;
    } else if (paymentMethod === "credit" && installments && installments >= 4 && cardBrand) {
      // Cartão 4x ou mais: usar taxa específica da bandeira
      taxRate = this.getTaxByInstallment(installments, cardBrand);
      isUsingPlatformTax = false;
    } else {
      // Fallback para taxa da plataforma
      taxRate = this.platformTax;
      isUsingPlatformTax = true;
    }

    const taxAmount = subtotal * (taxRate / 100);
    const totalWithTax = subtotal + taxAmount;

    return {
      taxRate,
      taxAmount,
      totalWithTax,
      isUsingPlatformTax
    };
  }

  /**
   * Aplica a taxa da plataforma nos valores de exibição (SearchResults e EventDetails)
   */
  applyPlatformTax(value: number): number {
    return value * (1 + this.platformTax / 100);
  }

  /**
   * Calcula o valor sem taxa (para casos onde precisamos do valor base)
   */
  removePlatformTax(valueWithTax: number): number {
    return valueWithTax / (1 + this.platformTax / 100);
  }

  /**
   * Aplica taxa específica em um valor
   */
  applySpecificTax(value: number, taxRate: number): number {
    return value * (1 + taxRate / 100);
  }

  /**
   * Calcula diferença de taxa e ajusta valores quando necessário
   */
  adjustForNewTax(
    originalValue: number,
    currentTaxRate: number,
    newTaxRate: number
  ): number {
    // Remove a taxa atual
    const baseValue = originalValue / (1 + currentTaxRate / 100);
    // Aplica a nova taxa
    return baseValue * (1 + newTaxRate / 100);
  }
}

/**
 * Hook para usar o TaxCalculator com dados do Supabase
 */
export const useTaxCalculator = (platformTax: number) => {
  const { getTaxByInstallment } = useTaxCheckout();

  const calculator = new TaxCalculator(platformTax, getTaxByInstallment);

  return {
    calculator,
    calculateTax: calculator.calculateTax.bind(calculator),
    applyPlatformTax: calculator.applyPlatformTax.bind(calculator),
    removePlatformTax: calculator.removePlatformTax.bind(calculator),
    applySpecificTax: calculator.applySpecificTax.bind(calculator),
    adjustForNewTax: calculator.adjustForNewTax.bind(calculator)
  };
};