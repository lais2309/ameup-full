-- Corrigir a função encrypt_sensitive_data para usar extensions.encrypt
CREATE OR REPLACE FUNCTION public.encrypt_sensitive_data(data_to_encrypt text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  encryption_key text := 'AmeUp2024!SecureKey#EnvironmentVars';
BEGIN
  IF data_to_encrypt IS NULL OR data_to_encrypt = '' THEN
    RETURN data_to_encrypt;
  END IF;
  
  -- Usar extensions.encrypt em vez de encrypt
  RETURN encode(extensions.encrypt(data_to_encrypt::bytea, encryption_key::bytea, 'aes'), 'base64');
END;
$function$;

-- Corrigir a função decrypt_sensitive_data para usar extensions.decrypt
CREATE OR REPLACE FUNCTION public.decrypt_sensitive_data(encrypted_data text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  encryption_key text := 'AmeUp2024!SecureKey#EnvironmentVars';
  decrypted_result text;
BEGIN
  -- Só permitir descriptografia se vem de edge function autorizada
  IF NOT is_authorized_edge_function() THEN
    RAISE EXCEPTION 'Acesso negado: função não autorizada para descriptografar dados sensíveis';
  END IF;
  
  IF encrypted_data IS NULL OR encrypted_data = '' THEN
    RETURN encrypted_data;
  END IF;
  
  BEGIN
    -- Usar extensions.decrypt em vez de decrypt
    decrypted_result := convert_from(extensions.decrypt(decode(encrypted_data, 'base64'), encryption_key::bytea, 'aes'), 'UTF8');
    
    -- Log sucesso da descriptografia (sem expor dados sensíveis)
    RAISE NOTICE 'Descriptografia bem-sucedida para dados de % bytes', length(encrypted_data);
    
    RETURN decrypted_result;
  EXCEPTION
    WHEN others THEN
      -- Log detalhado do erro específico
      RAISE NOTICE 'Erro na descriptografia: %, Estado SQL: %, Detalhe: %', SQLERRM, SQLSTATE, SQLERRM;
      
      -- Para casos críticos como service_url, não retornar dados criptografados
      -- Lançar exceção para forçar tratamento adequado
      RAISE EXCEPTION 'Falha crítica na descriptografia: %', SQLERRM;
  END;
END;
$function$;