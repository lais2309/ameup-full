-- Drop existing function and create new version that returns both token and service_url
DROP FUNCTION IF EXISTS public.get_environment_variable(text);

-- Create new get_environment_variable function that returns both token and service_url decrypted
CREATE OR REPLACE FUNCTION public.get_environment_variable(env_name text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  env_token text;
  env_url text;
BEGIN
  -- Verificar se vem de edge function autorizada
  IF NOT is_authorized_edge_function() THEN
    RAISE EXCEPTION 'Acesso negado: função não autorizada para acessar variáveis de ambiente';
  END IF;
  
  -- Log do acesso para auditoria
  INSERT INTO public.audit_logs (
    table_name,
    record_id,
    action,
    performed_by,
    context
  ) VALUES (
    'environment_variables',
    gen_random_uuid(),
    'SECURE_ACCESS',
    auth.uid(),
    jsonb_build_object(
      'environment_accessed', env_name,
      'function', 'get_environment_variable',
      'authorized', true,
      'timestamp', now()
    )
  );
  
  -- Buscar e descriptografar tanto o token quanto a service_url
  SELECT decrypt_sensitive_data(token), decrypt_sensitive_data(service_url)
  INTO env_token, env_url
  FROM public.environment_variables
  WHERE environment = env_name AND is_active = true
  LIMIT 1;
  
  -- Validar se encontrou os dados
  IF env_token IS NULL OR env_url IS NULL THEN
    RAISE EXCEPTION 'Variáveis de ambiente não encontradas para: %', env_name;
  END IF;
  
  -- Retornar objeto JSON com ambos os valores descriptografados
  RETURN jsonb_build_object(
    'token', env_token,
    'service_url', env_url
  );
END;
$function$;