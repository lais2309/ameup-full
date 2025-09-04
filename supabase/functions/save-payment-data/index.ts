import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  console.log('=== SAVE PAYMENT DATA FUNCTION START ===');
  console.log('Method:', req.method);
  console.log('URL:', req.url);
  console.log('Headers:', Object.fromEntries(req.headers.entries()));

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log('Handling CORS preflight request');
    return new Response(null, { 
      status: 200,
      headers: corsHeaders 
    });
  }

  try {
    // Criar cliente Supabase com service role para bypass RLS e header de autorização
    const supabaseServiceRole = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        global: {
          headers: {
            'x-ameup-source': 'checkout-backend'
          }
        }
      }
    );

    // Autenticar usuário
    const authHeader = req.headers.get('Authorization');
    console.log('Authorization header present:', !!authHeader);
    
    if (!authHeader) {
      console.log('ERROR: Missing authorization header');
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Verificar token do usuário
    const token = authHeader.replace('Bearer ', '');
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    console.log('User validation result:', { 
      hasUser: !!userData?.user, 
      userId: userData?.user?.id,
      userError: userError?.message 
    });
    
    if (userError || !userData.user) {
      console.log('ERROR: Invalid token or user not found');
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Parse do body da requisição
    const body = await req.json();
    console.log('Request body received:', { 
      hasHolderName: !!body.holder_name,
      hasHolderTaxId: !!body.holder_tax_id,
      hasLastFourNumbers: !!body.last_four_numbers,
      hasValidate: !!body.validate,
      hasInstallments: !!body.installments
    });
    
    const {
      holder_name,
      holder_tax_id,
      last_four_numbers,
      validate,
      installments,
      card_encrypted,
      flag
    } = body;

    // Validação dos dados
    if (!holder_name || !holder_tax_id || !last_four_numbers || !validate || !installments) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Log de criptografia (se card_encrypted estiver presente)
    if (card_encrypted) {
      console.log('pagbank 2 + encrypted | Encrypted card data received:', card_encrypted.substring(0, 20) + '...');
    }

    // Inserir dados na tabela profiles_payments usando service role
    console.log('Attempting to insert payment data for user:', userData.user.id);
    
    const { data, error } = await supabaseServiceRole
      .from('profiles_payments')
      .insert({
        holder_name,
        holder_tax_id,
        profiles_id: userData.user.id,
        last_four_numers: parseInt(last_four_numbers),
        validate,
        installments: parseInt(installments),
        card_encrypted: card_encrypted || null,
        flag: flag ? flag.toLowerCase() : null, // Salvar bandeira em minúsculo
        status: 'ativo',
        created_at: new Date().toISOString()
      })
      .select();

    console.log('Insert result:', { 
      success: !error, 
      dataCount: data?.length || 0,
      errorMessage: error?.message 
    });

    if (error) {
      console.error('ERROR: Failed to insert payment data:', error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('SUCCESS: Payment data saved successfully');
    return new Response(
      JSON.stringify({ success: true, data }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('FATAL ERROR in save-payment-data function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});