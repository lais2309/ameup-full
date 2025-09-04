import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  console.log('=== CREATE PAGBANK PUBLIC KEY FUNCTION START ===');
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      status: 200,
      headers: corsHeaders 
    });
  }

  try {
    // Criar cliente Supabase com service role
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

    // Verificar autenticação do usuário
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Usuário não autenticado' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Buscar e descriptografar as variáveis de ambiente ativas
    console.log('pagbank1 | debug | Starting environment variables fetch...');
    const startTime = Date.now();
    
    const { data: pagbankEnv, error: envError } = await supabaseServiceRole.rpc('get_environment_variable');

    const fetchTime = Date.now() - startTime;
    console.log('pagbank1 | debug | Environment fetch completed in:', fetchTime + 'ms');

    if (envError) {
      console.error('pagbank1 | error | Database function error:', JSON.stringify(envError, null, 2));
      console.error('pagbank1 | error | Error code:', envError.code);
      console.error('pagbank1 | error | Error message:', envError.message);
      console.error('pagbank1 | error | Error details:', envError.details);
      console.error('pagbank1 | error | Error hint:', envError.hint);
      
      return new Response(
        JSON.stringify({ 
          error: 'Erro na função de configuração do banco de dados',
          details: envError.message,
          code: envError.code
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (!pagbankEnv) {
      console.error('pagbank1 | error | No environment data returned from database');
      return new Response(
        JSON.stringify({ error: 'Nenhuma configuração de ambiente encontrada' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('pagbank1 | debug | Environment data received:', {
      hasToken: !!pagbankEnv.token,
      hasServiceUrl: !!pagbankEnv.service_url,
      environment: pagbankEnv.environment,
      tokenLength: pagbankEnv.token?.length || 0,
      serviceUrlLength: pagbankEnv.service_url?.length || 0
    });

    // Extrair token e service_url já descriptografados
    const pagbankToken = pagbankEnv.token;
    const pagbankServiceUrl = pagbankEnv.service_url;

    if (!pagbankToken || !pagbankServiceUrl) {
      console.error('pagbank1 | error | PagBank configuration incomplete - missing token or service_url');
      console.error('pagbank1 | debug | Token present:', !!pagbankToken);
      console.error('pagbank1 | debug | Service URL present:', !!pagbankServiceUrl);
      
      return new Response(
        JSON.stringify({ error: 'Configuração do PagBank incompleta' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('pagbank1 | debug | Configuration validated successfully');
    console.log('pagbank1 | debug | Environment:', pagbankEnv.environment);
    console.log('pagbank1 | debug | Service URL (masked):', pagbankServiceUrl.substring(0, 30) + '...');
    console.log('pagbank1 | debug | Token length:', pagbankToken?.length || 0);

    console.log('pagbank1 | public_key | Creating PagBank public key...');
    console.log('pagbank1 | public_key | Calling endpoint: POST', pagbankServiceUrl + 'public-keys');

    // Fazer a requisição para o PagBank para criar a chave pública com retry
    const maxRetries = 3;
    let lastError = null;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`pagbank1 | public_key | Attempt ${attempt}/${maxRetries}...`);
        const callStartTime = Date.now();
        
        const pagbankResponse = await fetch(`${pagbankServiceUrl}public-keys`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${pagbankToken}`,
            'accept': 'application/json',
            'content-type': 'application/json'
          },
          body: JSON.stringify({
            type: 'card'
          })
        });

        const callTime = Date.now() - callStartTime;
        console.log(`pagbank1 | public_key | Response received in ${callTime}ms`);
        console.log('pagbank1 | public_key | HTTP Status:', pagbankResponse.status);
        console.log('pagbank1 | public_key | Response OK:', pagbankResponse.ok);

        if (!pagbankResponse.ok) {
          const errorText = await pagbankResponse.text();
          console.error(`pagbank1 | error | PagBank API error (attempt ${attempt}):`, errorText);
          console.error('pagbank1 | error | Status:', pagbankResponse.status);
          console.error('pagbank1 | error | Status Text:', pagbankResponse.statusText);
          
          lastError = {
            status: pagbankResponse.status,
            statusText: pagbankResponse.statusText,
            body: errorText
          };
          
          // Se não for o último attempt, aguarda antes de tentar novamente
          if (attempt < maxRetries) {
            console.log(`pagbank1 | retry | Waiting before retry... (${attempt}/${maxRetries})`);
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt)); // backoff exponencial
            continue;
          }
          
          return new Response(
            JSON.stringify({ 
              error: 'Erro ao gerar chave pública do PagBank',
              details: errorText,
              status: pagbankResponse.status,
              attempts: attempt
            }),
            { 
              status: 500, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          );
        }

        const pagbankData = await pagbankResponse.json();
        const publicKey = pagbankData.public_key;

        console.log('pagbank1 | success | Public key created successfully');
        console.log('pagbank1 | success | Response time:', callTime + 'ms');
        console.log('pagbank1 | success | Attempts used:', attempt);
        console.log('pagbank1 | success | Public key (masked):', publicKey?.substring(0, 20) + '...');

        if (!publicKey) {
          console.error('pagbank1 | error | No public_key in PagBank response');
          console.error('pagbank1 | debug | Full response:', JSON.stringify(pagbankData, null, 2));
          
          return new Response(
            JSON.stringify({ error: 'Resposta inválida do PagBank - chave pública não encontrada' }),
            { 
              status: 500, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          );
        }

        return new Response(
          JSON.stringify({ 
            success: true, 
            public_key: publicKey,
            environment: pagbankEnv.environment,
            response_time_ms: callTime
          }),
          { 
            status: 200, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
        
      } catch (networkError) {
        console.error(`pagbank1 | error | Network error (attempt ${attempt}):`, networkError.message);
        console.error('pagbank1 | error | Error type:', networkError.name);
        
        lastError = networkError;
        
        if (attempt < maxRetries) {
          console.log(`pagbank1 | retry | Network retry... (${attempt}/${maxRetries})`);
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
          continue;
        }
        
        return new Response(
          JSON.stringify({ 
            error: 'Erro de rede ao conectar com PagBank',
            details: networkError.message,
            attempts: attempt
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }
    }

  } catch (error) {
    console.error('FATAL ERROR in create-pagbank-publickey:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});