import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAmeUpTax } from './useAmeUpTax';
import { 
  extractSupplierIds, 
  generatePagBankCreditOrderJson, 
  calculateTotalAmount 
} from '@/utils/pagbankJsonGenerator';
import { toast } from 'sonner';
import { processPixApiError } from '@/utils/paymentErrorMapping';

interface TaxIdData {
  taxId: string;
  documentType: 'cpf' | 'cnpj';
}

interface CreditCardData {
  cardNumber?: string;
  cardName: string;
  holderTaxId: string;
  expiryMonth?: string;
  expiryYear?: string;
  cvv?: string;
  installments: string;
  encryptedCard?: string;
  cardBrand: string;
  type: 'credit' | 'saved';
  cardId?: string; // Para cartões salvos
}

interface CreditPaymentResult {
  success: boolean;
  orderId?: string;
  charges?: any;
  error?: string;
}

export const usePagBankCreditPayment = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { calculateAmeUpTax } = useAmeUpTax();

  const updateDeliverySupplierPayments = useCallback(async (
    eventId: string,
    supplierIds: string[],
    ameupTaxRate: number
  ): Promise<boolean> => {
    try {
      console.log('🔄 [Credit Delivery Update] Starting delivery_supplier.payments update');
      
      // Buscar dados do evento atual
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select('delivery_supplier, guest_count')
        .eq('id', eventId)
        .single();

      if (eventError || !eventData) {
        console.error('❌ [Credit Delivery Update] Error fetching event:', eventError);
        return false;
      }

      const deliverySupplier = eventData.delivery_supplier || [];
      console.log('📊 [Credit Delivery Update] Current delivery_supplier:', Array.isArray(deliverySupplier) ? deliverySupplier.length : 0, 'items');

      const updatedDeliverySupplier = Array.isArray(deliverySupplier) ? deliverySupplier.map((supplier: any) => {
        if (supplierIds.includes(supplier.supplier_id)) {
          const currentPayments = supplier.payments || [];
          const supplierTotalAmount = calculateTotalAmount([supplier]);
          const ameupPayment = Math.round((supplierTotalAmount * ameupTaxRate) / 100);
          const supplierPayment = supplierTotalAmount - ameupPayment;

          const updatedPayments = [
            ...currentPayments.filter((p: any) => p.receiver !== 'supplier' && p.receiver !== 'ameup'),
            {
              receiver: 'supplier',
              amount: supplierPayment,
              total_split: supplierPayment,
              account_id: supplier.account || 'ACCO_8C707C9E-34CC-4205-8F01-CCC6604206B9'
            },
            {
              receiver: 'ameup',
              amount: ameupPayment,
              total_split: ameupPayment,
              account_id: 'ACCO_C441E21F-2C34-4B2A-AA90-3308EAA6D480'
            }
          ];

          console.log(`💰 [Credit Delivery Update] Supplier ${supplier.supplier_id}: ${supplierPayment} + AmeUp: ${ameupPayment}`);

          return {
            ...supplier,
            payments: updatedPayments
          };
        }
        return supplier;
      }) : [];

      const { error: updateError } = await supabase
        .from('events')
        .update({ 
          delivery_supplier: updatedDeliverySupplier,
          updated_at: new Date().toISOString()
        })
        .eq('id', eventId);

      if (updateError) {
        console.error('❌ [Credit Delivery Update] Error updating:', updateError);
        return false;
      }

      console.log('✅ [Credit Delivery Update] Successfully updated delivery_supplier.payments');
      return true;

    } catch (error) {
      console.error('❌ [Credit Delivery Update] Unexpected error:', error);
      return false;
    }
  }, []);

  const processCreditCardPayment = useCallback(async (
    eventId: string,
    creditCardData: CreditCardData,
    taxIdData: TaxIdData
  ): Promise<CreditPaymentResult> => {
    try {
      setIsProcessing(true);
      console.log('🚀 [Credit Payment] Starting credit card payment process');

      // 1. Buscar dados do evento
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select('*')
        .eq('id', eventId)
        .single();

      if (eventError || !eventData) {
        console.error('❌ [Credit Payment] Error fetching event:', eventError);
        throw new Error('Evento não encontrado');
      }

      // 2. Buscar dados do perfil
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', eventData.user_id)
        .single();

      if (profileError || !profileData) {
        console.error('❌ [Credit Payment] Error fetching profile:', profileError);
        throw new Error('Perfil não encontrado');
      }

      // 3. Calcular taxa AmeUp
      const supplierIds = extractSupplierIds(eventData.selected_suppliers);
      const installmentId = parseInt(creditCardData.installments);
      
      console.log('🧮 [Credit Payment] Calculating tax for installments:', installmentId, 'Card brand:', creditCardData.cardBrand);
      
      const ameupTaxResult = await calculateAmeUpTax(
        installmentId,
        creditCardData.cardBrand,
        supplierIds
      );

      if (!ameupTaxResult.success || ameupTaxResult.taxRate === undefined) {
        console.error('❌ [Credit Payment] Error calculating tax:', ameupTaxResult.error);
        throw new Error('Erro ao calcular taxas');
      }

      const totalAmountWithTax = Math.round(eventData.total_value * (1 + (ameupTaxResult.taxRate / 100)));
      console.log('💰 [Credit Payment] Total with tax:', totalAmountWithTax, 'Tax rate:', ameupTaxResult.taxRate + '%');

      // 4. Buscar dados do cartão salvo se necessário
      let cardData = creditCardData;
      if (creditCardData.type === 'saved' && creditCardData.cardId) {
        console.log('💳 [Credit Payment] Using saved card:', creditCardData.cardId);
        
        const { data: savedCardData, error: cardError } = await supabase
          .from('profiles_payments')
          .select('*')
          .eq('id', creditCardData.cardId)
          .single();

        if (cardError || !savedCardData) {
          console.error('❌ [Credit Payment] Error fetching saved card:', cardError);
          throw new Error('Cartão salvo não encontrado');
        }

        cardData = {
          ...creditCardData,
          cardName: savedCardData.holder_name,
          holderTaxId: savedCardData.holder_tax_id || creditCardData.holderTaxId,
          encryptedCard: savedCardData.card_encrypted
        };
      } else {
        console.log('💳 [Credit Payment] Using new card');
      }

      console.log('🆔 [Credit Payment] Customer data being sent:', {
        name: profileData.full_name,
        email: profileData.email,
        tax_id: taxIdData.taxId?.replace(/\D/g, ''),
        tax_id_clean_length: taxIdData.taxId?.replace(/\D/g, '').length,
        document_type: taxIdData.documentType,
        phones: profileData.phone ? [{
          country: "55",
          area: profileData.phone.substring(0, 2),
          number: profileData.phone.substring(2),
          type: "MOBILE"
        }] : []
      });

      console.log('💳 [Credit Payment] Final card data:', {
        type: cardData.type,
        hasEncryptedCard: !!cardData.encryptedCard,
        hasHolderTaxId: !!cardData.holderTaxId,
        cardBrand: cardData.cardBrand || 'unknown'
      });

      // 5. Gerar JSON do pedido para cartão de crédito
      const orderData = generatePagBankCreditOrderJson(
        {
          id: eventData.id,
          event_code: eventData.event_code,
          user_id: eventData.user_id,
          guest_count: eventData.guest_count,
          total_value: eventData.total_value,
          event_date: eventData.event_date,
          selected_suppliers: eventData.selected_suppliers,
          delivery_supplier: Array.isArray(eventData.delivery_supplier) ? eventData.delivery_supplier : [],
          address_location: eventData.address_location,
          address_number: eventData.address_number,
          address_complement: eventData.address_complement,
          address_city: eventData.address_city,
          address_state: eventData.address_state,
          address_code: eventData.address_code
        },
        profileData,
        taxIdData,
        totalAmountWithTax,
        cardData,
        installmentId
      );

      console.log('📤 [Credit Payment] Making request to PagBank API with credit card data');
      console.log('📄 [Credit Payment] JSON payload summary:', {
        customer: orderData.customer.name,
        tax_id: orderData.customer.tax_id,
        charges_count: orderData.charges.length,
        total_amount: orderData.charges[0]?.amount?.value || 0,
        installments: orderData.charges[0]?.payment_method?.installments || 0
      });

      // 6. Chamar edge function create-pagbank-order
      const { data: response, error: functionError } = await supabase.functions.invoke(
        'create-pagbank-order',
        {
          body: { orderData }
        }
      );

      if (functionError) {
        console.error('❌ [Credit Payment] Edge function error:', functionError);
        throw new Error('Erro na comunicação com o servidor');
      }

      if (!response.success) {
        console.error('❌ [Credit Payment] PagBank API error:', response);
        
        if (response.errorCode) {
          const customErrorMessage = await processPixApiError(response.errorCode);
          throw new Error(customErrorMessage);
        }
        
        throw new Error(response.error || 'Erro no pagamento');
      }

      console.log('✅ [Credit Payment] Credit card order created successfully:', response.orderId);

      // 7. Atualizar delivery_supplier.payments
      const paymentsUpdated = await updateDeliverySupplierPayments(
        eventId,
        supplierIds,
        ameupTaxResult.taxRate
      );

      if (!paymentsUpdated) {
        console.warn('⚠️ [Credit Payment] Failed to update delivery supplier payments');
      }

      // 8. Atualizar status do evento
      const { error: updateEventError } = await supabase
        .from('events')
        .update({ 
          status: 'programado',
          payment_method: 'cartao_credito',
          payment_installment: installmentId,
          updated_at: new Date().toISOString()
        })
        .eq('id', eventId);

      if (updateEventError) {
        console.error('❌ [Credit Payment] Error updating event status:', updateEventError);
      } else {
        console.log('✅ [Credit Payment] Event status updated to "programado"');
      }

      return {
        success: true,
        orderId: response.orderId,
        charges: response.charges
      };

    } catch (error: any) {
      console.error('❌ [Credit Payment] Payment processing failed:', error);
      
      toast.error(error.message || 'Erro no processamento do pagamento');
      
      return {
        success: false,
        error: error.message || 'Erro desconhecido'
      };
    } finally {
      setIsProcessing(false);
    }
  }, [calculateAmeUpTax, updateDeliverySupplierPayments]);

  return {
    processCreditCardPayment,
    isProcessing
  };
};