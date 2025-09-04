import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAmeUpTax } from './useAmeUpTax';
import { 
  extractSupplierIds, 
  generatePagBankOrderJson, 
  calculateTotalAmount 
} from '@/utils/pagbankJsonGenerator';
import { toast } from 'sonner';
import { processPixApiError } from '@/utils/paymentErrorMapping';

interface TaxIdData {
  taxId: string;
  documentType: 'cpf' | 'cnpj';
}

interface PixPaymentResult {
  success: boolean;
  qrCode?: {
    id: string;
    text: string;
    amount: any;
    expirationDate: string;
    links: any;
  };
  orderId?: string;
  error?: string;
}

export const usePagBankPixPayment = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { calculateAmeUpTax } = useAmeUpTax();

  const updateDeliverySupplierPayments = useCallback(async (
    eventId: string,
    supplierIds: string[],
    ameupTaxRate: number
  ): Promise<boolean> => {
    try {
      console.log('🔄 [Delivery Update] Starting delivery_supplier.payments update');
      
      // Buscar dados do evento atual
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select('delivery_supplier, guest_count')
        .eq('id', eventId)
        .single();

      if (eventError || !eventData) {
        console.error('❌ [Delivery Update] Error fetching event:', eventError);
        return false;
      }

      if (!eventData.delivery_supplier || !Array.isArray(eventData.delivery_supplier)) {
        console.error('❌ [Delivery Update] No delivery_supplier data found');
        return false;
      }

      // Buscar method_supplier para cada fornecedor
      let supplierMethodMap = new Map();
      
      if (supplierIds.length > 0) {
        const { data: suppliersData, error: suppliersError } = await supabase
          .from('suppliers')
          .select('id, method_supplier')
          .in('id', supplierIds);

        if (suppliersError) {
          console.error('❌ [Delivery Update] Error fetching suppliers:', suppliersError);
          return false;
        }

        supplierMethodMap = new Map(
          suppliersData?.map(s => [s.id, s.method_supplier]) || []
        );
      } else {
        console.log('⚠️ [Delivery Update] No supplier IDs provided, using default method_supplier values');
      }

      // Atualizar payments para cada supplier
      const updatedDeliverySupplier = eventData.delivery_supplier.map((supplier: any) => {
        const supplierId = supplier.supplier_id;
        const methodSupplier = supplierMethodMap.get(supplierId) || 100;
        // Tentar múltiplos campos para encontrar o preço total
        const totalPrice = parseFloat(
          supplier.total_price || 
          supplier.value || 
          supplier.totalPrice || 
          supplier.price || 
          0
        );
        if (totalPrice <= 0) {
          console.warn(`⚠️ [Delivery Update] Invalid total_price for supplier ${supplierId}`);
          return supplier;
        }

        const ameupValue = totalPrice * (ameupTaxRate / 100);
        const totalSplit = totalPrice - ameupValue;

        let payments = [];

        // Criar único objeto de pagamento conforme nova especificação
        const eventDateObj = new Date();
        const dateCustody = new Date(eventDateObj);
        dateCustody.setDate(eventDateObj.getDate() + 6);
        
        payments = [{
          ...supplier.payments?.[0],
          date: new Date().toISOString().split('T')[0], // Data atual
          status: 'aguardando pagamento',
          account_id: supplier.payments?.[0]?.account_id,
          percentage: methodSupplier,
          total_price: totalPrice,
          ameup_tax: ameupTaxRate,
          ameup_value: ameupValue,
          total_split: totalSplit,
          date_custody: dateCustody.toISOString().split('T')[0]
        }];

        console.log(`💰 [Delivery Update] Updated payments for supplier ${supplierId}:`, {
          methodSupplier,
          totalPrice,
          ameupTaxRate,
          ameupValue,
          totalSplit,
          paymentsCount: payments.length
        });

        return {
          ...supplier,
          payments
        };
      });

      // Salvar no banco
      const { error: updateError } = await supabase
        .from('events')
        .update({ delivery_supplier: updatedDeliverySupplier })
        .eq('id', eventId);

      if (updateError) {
        console.error('❌ [Delivery Update] Error updating delivery_supplier:', updateError);
        return false;
      }

      console.log('✅ [Delivery Update] Successfully updated delivery_supplier.payments');
      return true;

    } catch (error) {
      console.error('💥 [Delivery Update] Fatal error:', error);
      return false;
    }
  }, []);

  const processPixPayment = useCallback(async (
    eventId: string,
    taxIdData: TaxIdData
  ): Promise<PixPaymentResult> => {
    setIsProcessing(true);
    
    try {
      console.log('🚀 [PIX Payment] Starting PIX payment process');
      
      // 1. Buscar dados do evento e perfil
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select(`
          id, event_code, user_id, total_value, event_date, guest_count,
          selected_suppliers, delivery_supplier, address_location, 
          address_number, address_complement, address_city, 
          address_state, address_code
        `)
        .eq('id', eventId)
        .single();

      if (eventError || !eventData) {
        throw new Error('Evento não encontrado');
      }

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('full_name, email, phone')
        .eq('id', eventData.user_id)
        .single();

      if (profileError || !profileData) {
        throw new Error('Dados do usuário não encontrados');
      }

      // 2. Extrair supplier IDs e calcular taxa AmeUp
      const supplierIds = extractSupplierIds(eventData.selected_suppliers);
      let ameupTaxRate = 0;
      
      if (supplierIds.length === 0) {
        console.warn('⚠️ [PIX Payment] No valid supplier UUIDs found, using default tax rate');
        // Usar taxa padrão quando nenhum UUID válido de fornecedor for encontrado
        ameupTaxRate = 5; // 5% como taxa padrão
        
        // Continuar com taxa padrão
        const paymentUpdateSuccess = await updateDeliverySupplierPayments(
          eventId, 
          [], // Array vazio pois não temos suppliers válidos
          ameupTaxRate
        );

        if (!paymentUpdateSuccess) {
          throw new Error('Erro ao atualizar dados de pagamento dos fornecedores');
        }
        
        console.log('📊 [PIX Payment] Using default tax rate:', {
          rate: ameupTaxRate,
          reason: 'No valid supplier UUIDs found'
        });
      } else {
        console.log('🧮 [PIX Payment] Calculating AmeUp tax for suppliers:', supplierIds);
        
        const ameupTaxResult = await calculateAmeUpTax(1, 'pix', supplierIds);
        
        if (!ameupTaxResult.success || ameupTaxResult.taxRate === undefined) {
          console.error('❌ [PIX Payment] Error calculating tax:', ameupTaxResult.error);
          ameupTaxRate = 0;
        } else {
          ameupTaxRate = ameupTaxResult.taxRate;
        }
        
        console.log('📊 [PIX Payment] AmeUp tax calculated:', {
          rate: ameupTaxRate,
          supplierCount: supplierIds.length
        });

        // 3. Atualizar delivery_supplier.payments
        const paymentUpdateSuccess = await updateDeliverySupplierPayments(
          eventId, 
          supplierIds, 
          ameupTaxRate
        );

        if (!paymentUpdateSuccess) {
          throw new Error('Erro ao atualizar dados de pagamento dos fornecedores');
        }
      }

      // 4. Buscar dados atualizados do evento
      const { data: updatedEventData, error: updatedError } = await supabase
        .from('events')
        .select('delivery_supplier, total_value')
        .eq('id', eventId)
        .single();

      if (updatedError || !updatedEventData) {
        throw new Error('Erro ao buscar dados atualizados do evento');
      }

      // 5. Usar valor total do evento diretamente
      const totalWithTax = eventData.total_value;
      
      console.log('💰 [PIX Payment] Total amount calculated:', {
        originalTotal: eventData.total_value,
        totalWithTax,
        taxRate: ameupTaxRate
      });

      // 6. Gerar JSON para PagBank
      const orderJson = generatePagBankOrderJson(
        { ...eventData, delivery_supplier: updatedEventData.delivery_supplier as any[] },
        profileData,
        taxIdData,
        totalWithTax
      );

      // 7. Chamar edge function para criar pedido no PagBank
      console.log('🏦 [PIX Payment] Calling PagBank API');
      
      const { data: pagbankResponse, error: pagbankError } = await supabase.functions.invoke(
        'create-pagbank-order',
        {
          body: { orderData: orderJson }
        }
      );

      if (pagbankError || !pagbankResponse?.success) {
        console.error('❌ [PIX Payment] PagBank API error:', pagbankError || pagbankResponse);
        
        // Verificar se é um erro específico da API PagBank com código
        if (pagbankResponse && !pagbankResponse.success && pagbankResponse.errorCode) {
          const customMessage = await processPixApiError(pagbankResponse.errorCode);
          throw new Error(customMessage);
        }
        
        throw new Error(pagbankResponse?.error || 'Erro ao criar pedido PIX');
      }

      console.log('✅ [PIX Payment] PIX order created successfully');
      
      return {
        success: true,
        qrCode: pagbankResponse.qrCode,
        orderId: pagbankResponse.orderId
      };

    } catch (error) {
      console.error('💥 [PIX Payment] Fatal error:', error);
      toast.error(error instanceof Error ? error.message : 'Erro ao processar pagamento PIX');
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    } finally {
      setIsProcessing(false);
    }
  }, [calculateAmeUpTax, updateDeliverySupplierPayments]);

  return {
    processPixPayment,
    isProcessing
  };
};