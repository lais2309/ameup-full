-- Corrigir get_environment_variable para só descriptografar service_url, não o token
CREATE OR REPLACE FUNCTION public.get_environment_variable()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  env_token text;
  env_url text;
  env_name text;
BEGIN
  -- Verificar se vem de edge function autorizada
  IF NOT is_authorized_edge_function() THEN
    RAISE EXCEPTION 'Acesso negado: função não autorizada para acessar variáveis de ambiente';
  END IF;
  
  -- Buscar token (não criptografado) e descriptografar apenas service_url
  SELECT token, decrypt_sensitive_data(service_url), environment
  INTO env_token, env_url, env_name
  FROM public.environment_variables
  WHERE is_active = true
  LIMIT 1;
  
  -- Validar se encontrou os dados
  IF env_token IS NULL OR env_url IS NULL THEN
    RAISE EXCEPTION 'Nenhuma variável de ambiente ativa encontrada';
  END IF;
  
  -- Log do acesso para auditoria
  INSERT INTO public.audit_logs (
    table_name,
    record_id,
    action,
    performed_by,
    context,
    ip_address,
    user_agent
  ) VALUES (
    'environment_variables',
    gen_random_uuid(),
    'SECURE_ACCESS',
    auth.uid(),
    jsonb_build_object(
      'environment_accessed', env_name,
      'function', 'get_environment_variable',
      'authorized', true,
      'active_only', true,
      'timestamp', now(),
      'security_level', 'HIGH'
    ),
    (current_setting('request.headers', true)::json ->> 'x-real-ip')::inet,
    current_setting('request.headers', true)::json ->> 'user-agent'
  );
  
  -- Retornar objeto JSON com token não criptografado e service_url descriptografado
  RETURN jsonb_build_object(
    'token', env_token,
    'service_url', env_url,
    'environment', env_name
  );
END;
$function$;