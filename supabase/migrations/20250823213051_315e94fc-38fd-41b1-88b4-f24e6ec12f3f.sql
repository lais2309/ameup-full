-- Fase 1: Criar função de validação de edge functions autorizadas
CREATE OR REPLACE FUNCTION public.is_authorized_edge_function()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
  -- Verificar se a requisição vem com header de identificação correto
  -- Este header será adicionado apenas pelas edge functions autorizadas
  RETURN COALESCE(
    (current_setting('request.headers', true)::json ->> 'x-ameup-source') = 'checkout-backend',
    false
  );
END;
$$;

-- Fase 2: Criar funções de criptografia para dados sensíveis
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.encrypt_sensitive_data(data_to_encrypt text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  encryption_key text := 'AmeUp2024!SecureKey#EnvironmentVars';
BEGIN
  IF data_to_encrypt IS NULL OR data_to_encrypt = '' THEN
    RETURN data_to_encrypt;
  END IF;
  
  RETURN encode(encrypt(data_to_encrypt::bytea, encryption_key::bytea, 'aes'), 'base64');
END;
$$;

CREATE OR REPLACE FUNCTION public.decrypt_sensitive_data(encrypted_data text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  encryption_key text := 'AmeUp2024!SecureKey#EnvironmentVars';
BEGIN
  -- Só permitir descriptografia se vem de edge function autorizada
  IF NOT is_authorized_edge_function() THEN
    RAISE EXCEPTION 'Acesso negado: função não autorizada para descriptografar dados sensíveis';
  END IF;
  
  IF encrypted_data IS NULL OR encrypted_data = '' THEN
    RETURN encrypted_data;
  END IF;
  
  RETURN convert_from(decrypt(decode(encrypted_data, 'base64'), encryption_key::bytea, 'aes'), 'UTF8');
EXCEPTION
  WHEN others THEN
    -- Se falhar na descriptografia, retornar null (dados podem já estar descriptografados)
    RETURN encrypted_data;
END;
$$;

-- Fase 3: Criar trigger para criptografia automática
CREATE OR REPLACE FUNCTION public.encrypt_environment_variables()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Criptografar token se não estiver já criptografado
  IF NEW.token IS NOT NULL AND LENGTH(NEW.token) < 100 THEN
    NEW.token = encrypt_sensitive_data(NEW.token);
  END IF;
  
  -- Criptografar service_url se não estiver já criptografado
  IF NEW.service_url IS NOT NULL AND LENGTH(NEW.service_url) < 200 THEN
    NEW.service_url = encrypt_sensitive_data(NEW.service_url);
  END IF;
  
  RETURN NEW;
END;
$$;

-- Aplicar trigger na tabela environment_variables
DROP TRIGGER IF EXISTS encrypt_environment_variables_trigger ON public.environment_variables;
CREATE TRIGGER encrypt_environment_variables_trigger
  BEFORE INSERT OR UPDATE ON public.environment_variables
  FOR EACH ROW
  EXECUTE FUNCTION encrypt_environment_variables();

-- Fase 4: Habilitar RLS na tabela environment_variables
ALTER TABLE public.environment_variables ENABLE ROW LEVEL SECURITY;

-- Fase 5: Criar políticas RLS ultra-restritivas

-- Política para SELECT: Apenas edge functions autorizadas com service role
CREATE POLICY "Authorized edge functions can select environment variables"
ON public.environment_variables
FOR SELECT
USING (
  -- Verificar se é service role E se vem de edge function autorizada
  (current_setting('role') = 'service_role' OR current_setting('role') = 'supabase_admin')
  AND is_authorized_edge_function()
);

-- Política para INSERT: Apenas admins
CREATE POLICY "Only admins can insert environment variables"
ON public.environment_variables
FOR INSERT
WITH CHECK (is_admin());

-- Política para UPDATE: Apenas admins
CREATE POLICY "Only admins can update environment variables"
ON public.environment_variables
FOR UPDATE
USING (is_admin())
WITH CHECK (is_admin());

-- Política para DELETE: Apenas admins
CREATE POLICY "Only admins can delete environment variables"
ON public.environment_variables
FOR DELETE
USING (is_admin());

-- Fase 6: Criar função auxiliar para acesso seguro aos dados
CREATE OR REPLACE FUNCTION public.get_environment_variable(env_name text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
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
  
  -- Buscar e descriptografar o token
  SELECT decrypt_sensitive_data(token), decrypt_sensitive_data(service_url)
  INTO env_token, env_url
  FROM public.environment_variables
  WHERE environment = env_name AND is_active = true
  LIMIT 1;
  
  -- Retornar apenas o token descriptografado
  RETURN env_token;
END;
$$;

-- Fase 7: Criar função para auditoria específica de environment_variables
CREATE OR REPLACE FUNCTION public.log_environment_variables_access()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- Log específico para acessos a environment_variables
  INSERT INTO public.audit_logs (
    table_name,
    record_id,
    action,
    old_values,
    new_values,
    performed_by,
    context,
    ip_address
  ) VALUES (
    'environment_variables_access',
    COALESCE(NEW.id, OLD.id),
    TG_OP,
    CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP != 'DELETE' THEN to_jsonb(NEW) ELSE NULL END,
    auth.uid(),
    jsonb_build_object(
      'source', 'environment_variables_trigger',
      'authorized_function', is_authorized_edge_function(),
      'current_role', current_setting('role', true),
      'headers', current_setting('request.headers', true)
    ),
    (current_setting('request.headers', true)::json ->> 'x-real-ip')::inet
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Aplicar trigger de auditoria (apenas para INSERT, UPDATE, DELETE)
DROP TRIGGER IF EXISTS audit_environment_variables_access ON public.environment_variables;
CREATE TRIGGER audit_environment_variables_access
  AFTER INSERT OR UPDATE OR DELETE ON public.environment_variables
  FOR EACH ROW
  EXECUTE FUNCTION log_environment_variables_access();

-- Comentários para documentação
COMMENT ON FUNCTION public.is_authorized_edge_function() IS 'Valida se a requisição vem de uma edge function autorizada do AmeUp (checkout backend)';
COMMENT ON FUNCTION public.encrypt_sensitive_data(text) IS 'Criptografa dados sensíveis usando AES';
COMMENT ON FUNCTION public.decrypt_sensitive_data(text) IS 'Descriptografa dados sensíveis - apenas para edge functions autorizadas';
COMMENT ON FUNCTION public.get_environment_variable(text) IS 'Acesso seguro a variáveis de ambiente - apenas para edge functions do checkout';
COMMENT ON TABLE public.environment_variables IS 'TABELA ULTRA-SEGURA: Acesso restrito apenas a edge functions autorizadas do checkout backend';