
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Criar cliente Supabase com service role e header de autorização
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      {
        global: {
          headers: {
            'x-ameup-source': 'checkout-backend'
          }
        }
      }
    );

    const { eventId, paymentMethod, cardDetails, amount, changeType, supplierId, changeData, userId } = await req.json();

    console.log("Processing payment:", { eventId, paymentMethod, amount });

    // Exemplo de acesso seguro a environment variables (se necessário)
    try {
      // Usar a função segura para acessar variáveis de ambiente criptografadas
      const { data: envData, error: envError } = await supabase
        .rpc('get_environment_variable', { env_name: 'production' });
      
      if (envData) {
        console.log("Environment variable accessed securely");
      }
    } catch (envError) {
      console.log("Environment variable access not needed or restricted:", envError);
    }

    // Validar se o evento existe
    const { data: events, error: eventError } = await supabase
      .from("events")
      .select("*")
      .eq("id", eventId);

    if (eventError) {
      console.error("Erro ao buscar evento:", eventError);
      throw new Error("Erro ao acessar dados do evento");
    }

    if (!events || events.length === 0) {
      console.error("Nenhum evento encontrado com ID:", eventId);
      throw new Error("Evento não encontrado");
    }

    const event = events[0];

    // Handle change type payment
    if (changeType && supplierId && changeData) {
      console.log("Processing change payment:", { changeType, supplierId, changeData });
      
      // Update the supplier in delivery_supplier array with changes
      const deliverySuppliers = Array.isArray(event.delivery_supplier) 
        ? event.delivery_supplier 
        : [];
      
      const updatedSuppliers = deliverySuppliers.map((supplier: any) => {
        if (supplier.supplier_id === supplierId) {
          const existingChanges = supplier.changes || [];
          const newChange = {
            type: changeType === "guests" ? "guest_change" : "hour_change",
            date: new Date().toISOString().split('T')[0],
            before_value: changeType === "guests" ? changeData.guestsBefore : changeData.hoursBefore,
            after_value: changeType === "guests" ? changeData.guestsAfter : changeData.hoursAfter,
            original_total: changeData.originalValue,
            new_total: changeData.newValue,
            additional_amount: changeData.additionalAmount,
            payment_method: paymentMethod,
            payment_status: "processado",
            created_at: new Date().toISOString()
          };
          
          return {
            ...supplier,
            changes: [...existingChanges, newChange]
          };
        }
        return supplier;
      });

      // Update event with new total and status
      const newTotalValue = event.total_value + changeData.additionalAmount;
      const newStatus = changeType === "guests" ? "redimensionado" : "prorrogado";
      const newGuestCount = changeType === "guests" ? changeData.guestsAfter : event.guest_count;

      await supabase
        .from("events")
        .update({
          delivery_supplier: updatedSuppliers,
          total_value: newTotalValue,
          guest_count: newGuestCount,
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq("id", eventId);

      return new Response(
        JSON.stringify({
          success: true,
          message: "Alteração processada com sucesso",
          approval_code: generateApprovalCode(),
          change_type: changeType,
          additional_amount: changeData.additionalAmount
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    // Note: Como não temos tabela payment_sessions para eventos, vamos simular o processamento
    // Em produção, você criaria uma sessão de pagamento real aqui
    console.log("Event found:", { eventId: event.id, userId: event.user_id, amount });
    
    const mockPaymentSession = {
      id: `session_${Date.now()}`,
      event_id: eventId,
      user_id: event.user_id,
      amount: amount,
      status: "pending",
      metadata: {
        paymentData: (paymentMethod === "credit" || paymentMethod === "cartao_credito") ? {
          installments: cardDetails?.installments || 1,
          cardBrand: "visa",
          holderName: cardDetails?.holderName
        } : {},
        created_at: new Date().toISOString()
      }
    };

    // Simular processamento baseado no método
    if (paymentMethod === "pix") {
      // Para PIX: gerar código e QR Code
      const pixCode = generatePixCode(amount, mockPaymentSession.id);
      
      return new Response(JSON.stringify({
        success: true,
        sessionId: mockPaymentSession.id,
        pixCode,
        qrCodeUrl: generateQrCodeUrl(pixCode)
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (paymentMethod === "credit" || paymentMethod === "cartao_credito") {
      // Para cartão: simular processamento
      // Em produção, aqui você faria a chamada para o gateway de pagamento
      
      // Simular delay de processamento
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Simular aprovação (95% de sucesso para testes)
      const isApproved = Math.random() > 0.05;
      
      if (isApproved) {
        // Atualizar status do evento para pago
        await supabase
          .from("events")
          .update({
            status: "programado",
            payment_method: paymentMethod === "cartao_credito" ? "cartao_credito" : "credit"
          })
          .eq("id", eventId);

        // Enviar email de confirmação após pagamento aprovado
        try {
          const emailResponse = await supabase.functions.invoke('send-payment-confirmation', {
            body: {
              eventId,
              userId: event.user_id,
              paymentMethod: paymentMethod === "cartao_credito" ? "cartao_credito" : "credit", 
              amount,
              approvalCode: generateApprovalCode()
            }
          });

          if (emailResponse.error) {
            console.error("Error sending confirmation email:", emailResponse.error);
            // Não falhar o pagamento se o email falhar
          } else {
            console.log("Confirmation email sent successfully");
          }
        } catch (emailError) {
          console.error("Failed to send confirmation email:", emailError);
          // Email falha não deve afetar o pagamento
        }

        return new Response(JSON.stringify({
          success: true,
          sessionId: mockPaymentSession.id,
          status: "approved",
          transactionId: `txn_${Date.now()}`,
          approvalCode: generateApprovalCode()
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } else {
        return new Response(JSON.stringify({
          success: false,
          error: "Pagamento recusado pelo banco",
          sessionId: mockPaymentSession.id,
          status: "declined"
        }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else {
      return new Response(JSON.stringify({
        success: false,
        error: "Método de pagamento não suportado"
      }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

  } catch (error) {
    console.error("Payment processing error:", error);
    return new Response(JSON.stringify({ 
      error: error.message || "Erro interno do servidor" 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// Funções auxiliares
function generatePixCode(amount: number, sessionId: string): string {
  // Gerar código PIX simulado
  const merchantId = "36c6e0ad-bae1-4f24-8e87-0e8b4e238a6c";
  return `00020126580014br.gov.bcb.pix0136${merchantId}5204000053039865802BR5925AME PLATAFORMA DIGITAL6009SAO PAULO62070503***6304`;
}

function generateQrCodeUrl(pixCode: string): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(pixCode)}`;
}

function generateApprovalCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}
