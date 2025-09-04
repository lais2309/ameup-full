import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-ameup-source',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🏦 [PagBank Order] Starting PagBank order creation');
    
    const { orderData } = await req.json();
    
    if (!orderData) {
      throw new Error('Order data is required');
    }

    // Get environment variables directly from secrets
    console.log('🔑 [PagBank Order] Loading environment variables from secrets');
    const serviceUrl = Deno.env.get('PAGBANK_API_URL');
    const token = Deno.env.get('PAGBANK_TOKEN');

    if (!serviceUrl || !token) {
      console.error('❌ [PagBank Order] Missing required environment variables');
      throw new Error('Missing PAGBANK_API_URL or PAGBANK_TOKEN secrets');
    }
    
    console.log('📤 [PagBank Order] Making request to PagBank API:', {
      url: `${serviceUrl}/orders`,
      hasToken: !!token,
      orderDataKeys: Object.keys(orderData)
    });

    // Log complete request for debugging
    console.log('📄 [PagBank Order] Complete order data:', JSON.stringify(orderData, null, 2));

    // Make request to PagBank
    const response = await fetch(`${serviceUrl}/orders`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'x-ameup-source': 'checkout-backend'
      },
      body: JSON.stringify(orderData)
    });

    const responseData = await response.json();
    
    console.log('📥 [PagBank Order] PagBank API response:', {
      status: response.status,
      ok: response.ok,
      hasQrCodes: !!responseData.qr_codes,
      qrCodesLength: responseData.qr_codes?.length || 0
    });

    if (!response.ok) {
      console.error('❌ [PagBank Order] PagBank API error:', responseData);
      
      // Para erros 400 e 409, tentar extrair o código de erro específico
      if (response.status === 400 || response.status === 409) {
        let errorCode = null;
        
        // Tentar extrair código de erro de diferentes estruturas possíveis
        if (responseData.error_messages && responseData.error_messages.length > 0) {
          errorCode = responseData.error_messages[0].code;
        } else if (responseData.code) {
          errorCode = responseData.code;
        } else if (responseData.errors && responseData.errors.length > 0) {
          errorCode = responseData.errors[0].code;
        }
        
        console.log('🔍 [PagBank Order] Extracted error code:', errorCode);
        
        return new Response(
          JSON.stringify({
            success: false,
            error: 'PagBank API error',
            statusCode: response.status,
            errorCode: errorCode,
            details: responseData
          }),
          { 
            status: 200, // Retorna 200 para que o frontend possa processar o erro específico
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }
      
      throw new Error(`PagBank API error: ${response.status} - ${JSON.stringify(responseData)}`);
    }

    // Extract QR code information
    const qrCode = responseData.qr_codes?.[0];
    if (!qrCode) {
      console.error('❌ [PagBank Order] No QR code in response');
      throw new Error('No QR code received from PagBank');
    }

    console.log('✅ [PagBank Order] PIX order created successfully', {
      orderId: responseData.id,
      qrCodeId: qrCode.id,
      amount: qrCode.amount?.value,
      expirationDate: qrCode.expiration_date
    });

    return new Response(JSON.stringify({
      success: true,
      orderId: responseData.id,
      qrCode: {
        id: qrCode.id,
        text: qrCode.text,
        amount: qrCode.amount,
        expirationDate: qrCode.expiration_date,
        links: qrCode.links
      },
      fullResponse: responseData
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('💥 [PagBank Order] Fatal error:', error);
    
    return new Response(JSON.stringify({ 
      error: error.message,
      success: false
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});