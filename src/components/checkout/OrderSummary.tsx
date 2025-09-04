
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Calendar, Users, MapPin, Package, Shield } from "lucide-react";
import { processSelectedSuppliers, formatCurrency, type CategorySummary } from "./utils/supplierSummaryUtils";
import { formatDateForDisplay } from "@/utils/dateUtils";

interface EventData {
  id: string;
  guest_count: number;
  total_value: number;
  event_date: string;
  selected_suppliers: any;
  status: string;
  payment_method: string;
  party_name: string;
  event_type: string;
  user_id: string;
}

interface OrderSummaryProps {
  event: EventData;
  taxRate?: number;
  installmentId?: number;
  cardBrand?: string;
  paymentMethod?: string;
}

export const OrderSummary = ({ event, taxRate = 0, installmentId, cardBrand, paymentMethod }: OrderSummaryProps) => {

  const categorySummaries = processSelectedSuppliers(event.selected_suppliers);
  
  // Calcular subtotal somando os valores das categorias do resumo financeiro
  const subtotal = categorySummaries.reduce((sum, category) => sum + category.totalValue, 0);
  
  // Calcular taxa baseada no método de pagamento
  const isCardPayment = paymentMethod === 'credit';
  const isPix = paymentMethod === 'pix';
  const isCardWith4OrMoreInstallments = isCardPayment && installmentId && installmentId >= 4;
  
  // Determinar taxa atual baseado nas regras de negócio
  let currentTaxRate: number;
  if (isPix || (isCardPayment && installmentId && installmentId <= 3)) {
    // PIX ou cartão 1-3x: usar taxa da plataforma (já inclusa no subtotal)
    currentTaxRate = 0; // Taxa já aplicada no subtotal
  } else if (isCardWith4OrMoreInstallments && taxRate) {
    // Cartão 4x+: usar taxa específica da bandeira
    currentTaxRate = taxRate;
  } else {
    // Fallback: sem taxa adicional (já inclusa no subtotal)
    currentTaxRate = 0;
  }
  
  const fee = subtotal * (currentTaxRate / 100);
  const total = subtotal + fee;

  // Label da taxa baseado no método de pagamento
  const feeLabel = isCardWith4OrMoreInstallments && cardBrand && installmentId && currentTaxRate > 0
    ? `Taxa do cartão (${cardBrand} ${installmentId}x) (${currentTaxRate}%)`
    : currentTaxRate > 0 
    ? `Taxa adicional (${currentTaxRate}%)`
    : 'Taxa da plataforma (incluída no preço)';

  return (
    <div className="space-y-6">
      <Card className="sticky top-24">
        <CardHeader>
          <CardTitle>Resumo do Pedido</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Event Details */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-gray-500" />
              <span>{formatDateForDisplay(event.event_date)}</span>
            </div>
            
            <div className="flex items-center gap-2 text-sm">
              <Users className="w-4 h-4 text-gray-500" />
              <span>{event.guest_count} convidados</span>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <Package className="w-4 h-4 text-gray-500" />
              <span>{categorySummaries.length} categoria(s) selecionada(s)</span>
            </div>
          </div>

          <Separator />

          {/* Resumo Financeiro Simplificado - igual ao EventDetailsPage */}
          <div>
            <h4 className="font-medium mb-3">Resumo Financeiro</h4>
            <div className="space-y-3">
              {categorySummaries.length > 0 ? (
                categorySummaries.map((category) => (
                  <div key={category.categoryId} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{category.categoryIcon}</span>
                      <span className="font-medium text-gray-900">{category.categoryName}</span>
                    </div>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(category.totalValue)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 italic">
                  Nenhum fornecedor selecionado
                </p>
              )}
            </div>
          </div>

          <Separator />

          {/* Pricing */}
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            
            {currentTaxRate > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">{feeLabel}</span>
                <span className="text-gray-600">{formatCurrency(fee)}</span>
              </div>
            )}

            <Separator />

            <div className="flex justify-between font-semibold text-lg">
              <span>Total</span>
              <span className="text-primary">{formatCurrency(total)}</span>
            </div>
          </div>

          {/* Security Badge - usando cores da paleta */}
          <div className="bg-orange-50 border border-orange-200 p-3 rounded-lg">
            <div className="flex items-center gap-2 text-xs text-orange-700">
              <Shield className="w-4 h-4 text-orange-600" />
              Pagamento processado com segurança
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
