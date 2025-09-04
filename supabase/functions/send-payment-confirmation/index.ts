import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { Resend } from "npm:resend@2.0.0";
import { corsHeaders } from "../_shared/cors.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

interface PaymentConfirmationRequest {
  eventId: string;
  userId: string;
  paymentMethod: string;
  amount: number;
  approvalCode?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Starting payment confirmation email process");
    
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { eventId, userId, paymentMethod, amount, approvalCode }: PaymentConfirmationRequest = await req.json();

    console.log("Processing payment confirmation email for:", { eventId, userId, paymentMethod });

    // Buscar dados do evento e do usuário
    const [eventResult, userResult] = await Promise.all([
      supabase
        .from("events")
        .select("*, selected_suppliers, delivery_supplier")
        .eq("id", eventId)
        .single(),
      supabase
        .from("profiles")
        .select("full_name, email")
        .eq("id", userId)
        .single()
    ]);

    if (eventResult.error || !eventResult.data) {
      throw new Error("Evento não encontrado");
    }

    if (userResult.error || !userResult.data) {
      throw new Error("Usuário não encontrado");
    }

    const event = eventResult.data;
    const user = userResult.data;

    console.log("Event and user data retrieved:", { 
      eventCode: event.event_code, 
      userEmail: user.email 
    });

    // Buscar informações dos fornecedores
    const supplierIds = extractSupplierIds(event.selected_suppliers);
    const { data: suppliers } = await supabase
      .from("suppliers")
      .select("id, name, logo_url, service_type")
      .in("id", supplierIds);

    // Formatar lista de fornecedores
    const suppliersList = suppliers?.map(supplier => ({
      name: supplier.name,
      service: supplier.service_type,
      logo: supplier.logo_url
    })) || [];

    // Formatar data do evento
    const eventDate = new Date(event.event_date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    // Formatar valor
    const formattedAmount = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(amount);

    // Criar HTML do email
    const emailHtml = createPaymentConfirmationEmail({
      customerName: user.full_name,
      eventCode: event.event_code,
      eventType: event.type_of_event,
      eventDate,
      partyName: event.party_name,
      guestCount: event.guest_count,
      totalAmount: formattedAmount,
      paymentMethod: getPaymentMethodName(paymentMethod),
      approvalCode,
      suppliers: suppliersList,
      address: formatAddress(event)
    });

    // Enviar email
    const emailResponse = await resend.emails.send({
      from: "AmeUp <onboarding@resend.dev>",
      to: [user.email],
      subject: `✅ Pagamento Confirmado - ${event.type_of_event} - ${eventDate}`,
      html: emailHtml
    });

    if (emailResponse.error) {
      console.error("Error sending email:", emailResponse.error);
      throw new Error("Erro ao enviar email de confirmação");
    }

    console.log("Payment confirmation email sent successfully:", emailResponse.data);

    // Log da operação para auditoria
    await supabase.rpc('log_sensitive_data_access', {
      table_accessed: 'payment_confirmation',
      record_accessed: eventId,
      access_type: 'EMAIL_SENT',
      additional_context: {
        email_sent_to: user.email,
        payment_method: paymentMethod,
        amount: amount,
        approval_code: approvalCode
      }
    });

    return new Response(JSON.stringify({
      success: true,
      message: "Email de confirmação enviado com sucesso",
      emailId: emailResponse.data?.id
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200
    });

  } catch (error: any) {
    console.error("Error in send-payment-confirmation:", error);
    return new Response(JSON.stringify({
      error: error.message || "Erro interno do servidor"
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});

// Função para extrair IDs de fornecedores do JSON
function extractSupplierIds(selectedSuppliers: any): string[] {
  const ids: string[] = [];
  
  if (!selectedSuppliers) return ids;

  // Iterar pelas categorias
  Object.values(selectedSuppliers).forEach((category: any) => {
    if (Array.isArray(category)) {
      category.forEach((item: any) => {
        if (item.supplier_id) {
          ids.push(item.supplier_id);
        }
        if (item.id && typeof item.id === 'string' && item.id.length > 30) {
          ids.push(item.id);
        }
      });
    }
  });

  return [...new Set(ids)]; // Remove duplicatas
}

// Função para formatar endereço
function formatAddress(event: any): string {
  const parts = [];
  if (event.address_location) parts.push(event.address_location);
  if (event.address_number) parts.push(event.address_number);
  if (event.address_complement) parts.push(event.address_complement);
  if (event.address_city) parts.push(event.address_city);
  if (event.address_state) parts.push(event.address_state);
  if (event.address_code) parts.push(`CEP: ${event.address_code}`);
  
  return parts.join(', ') || 'Endereço não informado';
}

// Função para obter nome do método de pagamento
function getPaymentMethodName(method: string): string {
  switch (method) {
    case 'credit':
    case 'cartao_credito':
      return 'Cartão de Crédito';
    case 'pix':
      return 'PIX';
    default:
      return 'Não informado';
  }
}

// Template HTML do email
function createPaymentConfirmationEmail(data: {
  customerName: string;
  eventCode: string;
  eventType: string;
  eventDate: string;
  partyName?: string;
  guestCount: number;
  totalAmount: string;
  paymentMethod: string;
  approvalCode?: string;
  suppliers: Array<{ name: string; service: string; logo?: string }>;
  address: string;
}): string {
  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Pagamento Confirmado - AmeUp</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; background: #fff; }
        .header { background: #CADD67; color: white; padding: 30px 20px; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; }
        .content { padding: 30px 20px; }
        .event-details { background: #f8fafc; border-radius: 8px; padding: 20px; margin: 20px 0; }
        .detail-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
        .detail-label { font-weight: bold; color: #64748b; }
        .detail-value { color: #1e293b; }
        .suppliers-section { margin: 20px 0; }
        .supplier-item { background: white; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px; margin-bottom: 8px; display: flex; align-items: center; }
        .supplier-logo { width: 40px; height: 40px; border-radius: 4px; margin-right: 12px; object-fit: cover; }
        .supplier-info h4 { margin: 0; font-size: 14px; }
        .supplier-info p { margin: 0; color: #64748b; font-size: 12px; }
        .amount-highlight { background: #fb583a; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0; }
        .amount-value { font-size: 24px; font-weight: bold; color: #ffffff; }
        .amount-detail { font-size: 14px; color: #434040; }
        .next-steps { background: #e4e4e4; border-left: 4px solid #CADD67; padding: 15px; margin: 20px 0; }
        .footer { background: #434040; color: #9ca3af; padding: 20px; text-align: center; font-size: 12px; }
        .button { background: #fb583a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 10px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎉 Pagamento Confirmado!</h1>
          <p>Seu evento está confirmado e os fornecedores foram notificados</p>
        </div>
        
        <div class="content">
          <p>Olá, <strong>${data.customerName}</strong>!</p>
          
          <p>Seu pagamento foi processado com sucesso! Aqui estão os detalhes do seu evento:</p>
          
          <div class="event-details">
            <div class="detail-row">
              <span class="detail-label">Código do Evento:</span>
              <span class="detail-value">${data.eventCode}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Tipo de Evento:</span>
              <span class="detail-value">${data.eventType}</span>
            </div>
            ${data.partyName ? `
            <div class="detail-row">
              <span class="detail-label">Nome da Festa:</span>
              <span class="detail-value">${data.partyName}</span>
            </div>
            ` : ''}
            <div class="detail-row">
              <span class="detail-label">Data:</span>
              <span class="detail-value">${data.eventDate}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Número de Convidados:</span>
              <span class="detail-value">${data.guestCount} pessoas</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Local:</span>
              <span class="detail-value">${data.address}</span>
            </div>
          </div>
          
          <div class="amount-highlight">
            <div style="color: #434040;">Valor Total Pago</div>
            <div class="amount-value">${data.totalAmount}</div>
            <div class="amount-detail">
              Método: ${data.paymentMethod}
            </div>
          </div>
          
          ${data.suppliers.length > 0 ? `
          <div class="suppliers-section">
            <h3>Fornecedores Contratados:</h3>
            ${data.suppliers.map(supplier => `
              <div class="supplier-item">
                ${supplier.logo ? `<img src="${supplier.logo}" alt="${supplier.name}" class="supplier-logo">` : '<div class="supplier-logo" style="background: #e2e8f0;"></div>'}
                <div class="supplier-info">
                  <h4>${supplier.name}</h4>
                  <p>${supplier.service}</p>
                </div>
              </div>
            `).join('')}
          </div>
          ` : ''}
          
          <div class="next-steps">
            <h3>📋 Próximos Passos:</h3>
            <ul>
              <li>Os fornecedores foram notificados e estão planejando a entrega do seu evento</li>
              <li>Você pode acompanhar o progresso e editar informações na sua área "Meus Eventos"</li>
              <li>Você poderá falar a qualquer momento com os fornecedores contratados</li>
            </ul>
            <p>Em caso de apoio, entre em contato conosco, estamos aqui para o que precisar ❤️</p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://ameup.com/meus-eventos" class="button">Ver Meus Eventos</a>
          </div>
          
          <p>Obrigado por escolher a AmeUp! Estamos ansiosos para tornar seu evento inesquecível.</p>
        </div>
        
        <div class="footer">
          <p><strong>Tudo para sua festa em um só lugar</strong></p>
          <p>Este é um email automático, não responda diretamente.</p>
          <p>Para suporte: relacionamento@ameup.com | WhatsApp: (11) 91493-5333</p>
        </div>
      </div>
    </body>
    </html>
  `;
}