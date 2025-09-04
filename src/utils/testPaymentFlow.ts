import { supabase } from '@/integrations/supabase/client';

interface TestPaymentData {
  eventId: string;
  userId: string;
  amount: number;
  paymentMethod: string;
  cardDetails?: {
    number: string;
    expiryMonth: string;
    expiryYear: string;
    cvv: string;
    holderName: string;
  };
}

export const testPaymentFlow = async (testData: TestPaymentData) => {
  console.log('🧪 [Test] Iniciando teste do fluxo de pagamento...');
  console.log('📧 [Test] Email de destino: lais.neves23@gmail.com');
  
  try {
    // 1. Primeiro, vamos verificar se o evento existe e seu status atual
    const { data: eventBefore, error: eventError } = await supabase
      .from('events')
      .select('id, event_code, status, user_id, total_value')
      .eq('id', testData.eventId)
      .single();
      
    if (eventError) {
      console.error('❌ [Test] Erro ao buscar evento:', eventError);
      return { error: 'Evento não encontrado' };
    }
    
    console.log('📋 [Test] Estado do evento antes:', eventBefore);
    
    // 2. Chamar o edge function process-payment
    console.log('🔄 [Test] Chamando process-payment...');
    
    const { data: paymentResult, error: paymentError } = await supabase.functions.invoke('process-payment', {
      body: {
        eventId: testData.eventId,
        userId: testData.userId,
        amount: testData.amount,
        paymentMethod: testData.paymentMethod,
        cardDetails: testData.cardDetails
      }
    });
    
    if (paymentError) {
      console.error('❌ [Test] Erro no process-payment:', paymentError);
      return { error: paymentError.message };
    }
    
    console.log('✅ [Test] Resposta do process-payment:', paymentResult);
    
    // 3. Verificar se o status do evento foi alterado
    const { data: eventAfter, error: eventAfterError } = await supabase
      .from('events')
      .select('id, event_code, status, payment_method')
      .eq('id', testData.eventId)
      .single();
      
    if (!eventAfterError) {
      console.log('📋 [Test] Estado do evento depois:', eventAfter);
      console.log(`🔄 [Test] Status mudou de "${eventBefore.status}" para "${eventAfter.status}"`);
    }
    
    return {
      success: true,
      eventBefore,
      eventAfter,
      paymentResult
    };
    
  } catch (error) {
    console.error('❌ [Test] Erro geral:', error);
    return { error: error.message };
  }
};

// Dados do teste usando evento e usuário existentes
export const runPaymentTest = () => {
  const testData: TestPaymentData = {
    eventId: 'd761800f-88c2-4d82-8414-c26bdd07b950', // Evento EVT-694625-HA6HMHJ4Q
    userId: 'bf310e18-8cbe-47f7-a59b-4adf7677bfb1',   // LAIS (para receber email)
    amount: 9155.31,
    paymentMethod: 'cartao_credito',
    cardDetails: {
      number: '4111111111111111',
      expiryMonth: '12',
      expiryYear: '2026',
      cvv: '123',
      holderName: 'LAIS NEVES'
    }
  };
  
  console.log('🎯 [Test] Executando teste completo...');
  return testPaymentFlow(testData);
};