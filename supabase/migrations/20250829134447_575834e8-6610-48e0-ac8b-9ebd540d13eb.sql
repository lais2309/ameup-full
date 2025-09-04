-- Fase 1A: Security Hardening - Database Functions e Audit Enhancement

-- 1. Corrigir search_path em todas as funções do banco para prevenir vulnerabilidades
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
    NEW.updated_at = now();
    NEW.version = OLD.version + 1;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.encrypt_sensitive_data(data_to_encrypt text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  encryption_key text := 'AmeUp2024!SecureKey#EnvironmentVars';
BEGIN
  IF data_to_encrypt IS NULL OR data_to_encrypt = '' THEN
    RETURN data_to_encrypt;
  END IF;
  
  RETURN encode(encrypt(data_to_encrypt::bytea, encryption_key::bytea, 'aes'), 'base64');
END;
$function$;

CREATE OR REPLACE FUNCTION public.decrypt_sensitive_data(encrypted_data text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.is_authorized_edge_function()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  -- Verificar se a requisição vem com header de identificação correto
  -- Este header será adicionado apenas pelas edge functions autorizadas
  RETURN COALESCE(
    (current_setting('request.headers', true)::json ->> 'x-ameup-source') = 'checkout-backend',
    false
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_environment_variable()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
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
  
  -- Buscar e descriptografar tanto o token quanto a service_url do registro ativo
  SELECT decrypt_sensitive_data(token), decrypt_sensitive_data(service_url), environment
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
  
  -- Retornar objeto JSON com ambos os valores descriptografados e o ambiente
  RETURN jsonb_build_object(
    'token', env_token,
    'service_url', env_url,
    'environment', env_name
  );
END;
$function$;

-- 2. Melhorar função de auditoria com validações adicionais
CREATE OR REPLACE FUNCTION public.log_audit_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
    old_data JSONB;
    new_data JSONB;
    changed_fields TEXT[] := '{}';
    field_name TEXT;
    performer_id UUID;
    risk_level TEXT := 'LOW';
BEGIN
    -- Converter OLD e NEW para JSONB
    IF TG_OP = 'DELETE' THEN
        old_data := to_jsonb(OLD);
        new_data := NULL;
        risk_level := 'HIGH'; -- Deletions are high risk
    ELSIF TG_OP = 'INSERT' THEN
        old_data := NULL;
        new_data := to_jsonb(NEW);
    ELSE -- UPDATE
        old_data := to_jsonb(OLD);
        new_data := to_jsonb(NEW);
        
        -- Identificar campos que mudaram
        FOR field_name IN SELECT key FROM jsonb_each(old_data) LOOP
            IF old_data->field_name != new_data->field_name THEN
                changed_fields := array_append(changed_fields, field_name);
                
                -- Detectar mudanças de alto risco
                IF field_name IN ('role', 'is_approved', 'is_active', 'deleted_at', 'payment_status') THEN
                    risk_level := 'HIGH';
                ELSIF field_name IN ('email', 'phone', 'total_value', 'status') THEN
                    risk_level := 'MEDIUM';
                END IF;
            END IF;
        END LOOP;
    END IF;

    -- Determinar o performer_id, priorizando campos de auditoria ou auth.uid()
    performer_id := COALESCE(
        NEW.updated_by, 
        NEW.created_by, 
        OLD.updated_by, 
        auth.uid()
    );
    
    -- Só inserir log se temos um performer_id válido (usuário autenticado)
    IF performer_id IS NOT NULL THEN
        INSERT INTO public.audit_logs (
            table_name,
            record_id,
            action,
            old_values,
            new_values,
            changed_fields,
            performed_by,
            context,
            ip_address,
            user_agent
        ) VALUES (
            TG_TABLE_NAME,
            COALESCE(NEW.id, OLD.id),
            TG_OP,
            old_data,
            new_data,
            changed_fields,
            performer_id,
            jsonb_build_object(
                'trigger', 'auto', 
                'table_schema', TG_TABLE_SCHEMA,
                'risk_level', risk_level,
                'changed_field_count', array_length(changed_fields, 1),
                'timestamp', now()
            ),
            (current_setting('request.headers', true)::json ->> 'x-real-ip')::inet,
            current_setting('request.headers', true)::json ->> 'user-agent'
        );
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$function$;

-- 3. Função para detectar atividade suspeita
CREATE OR REPLACE FUNCTION public.detect_suspicious_activity()
RETURNS TABLE(
    user_id uuid,
    activity_type text,
    risk_score integer,
    details jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
    RETURN QUERY
    SELECT 
        al.performed_by as user_id,
        'HIGH_FREQUENCY_OPERATIONS' as activity_type,
        100 as risk_score,
        jsonb_build_object(
            'operation_count', COUNT(*),
            'time_window', '1 hour',
            'tables_affected', array_agg(DISTINCT al.table_name)
        ) as details
    FROM public.audit_logs al
    WHERE al.performed_at > now() - interval '1 hour'
        AND al.performed_by IS NOT NULL
    GROUP BY al.performed_by
    HAVING COUNT(*) > 50
    
    UNION ALL
    
    SELECT 
        al.performed_by as user_id,
        'FAILED_DECRYPT_ATTEMPTS' as activity_type,
        80 as risk_score,
        jsonb_build_object(
            'attempt_count', COUNT(*),
            'last_attempt', MAX(al.performed_at)
        ) as details
    FROM public.audit_logs al
    WHERE al.performed_at > now() - interval '1 hour'
        AND al.table_name = 'environment_variables'
        AND al.context->>'authorized' = 'false'
    GROUP BY al.performed_by
    HAVING COUNT(*) > 5;
END;
$function$;

-- 4. Função para registrar acesso a dados sensíveis
CREATE OR REPLACE FUNCTION public.log_sensitive_data_access(
    table_accessed text,
    record_accessed uuid,
    access_type text,
    additional_context jsonb DEFAULT '{}'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
    INSERT INTO public.audit_logs (
        table_name,
        record_id,
        action,
        performed_by,
        context,
        ip_address,
        user_agent
    ) VALUES (
        table_accessed || '_access',
        record_accessed,
        access_type,
        auth.uid(),
        jsonb_build_object(
            'sensitive_data_access', true,
            'access_timestamp', now(),
            'security_level', 'CRITICAL'
        ) || additional_context,
        (current_setting('request.headers', true)::json ->> 'x-real-ip')::inet,
        current_setting('request.headers', true)::json ->> 'user-agent'
    );
END;
$function$;

-- 5. Trigger melhorado para profiles_payments com log de acesso
CREATE OR REPLACE FUNCTION public.log_profiles_payments_access()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  -- Log específico para acessos a dados de pagamento com validações adicionais
  INSERT INTO public.audit_logs (
    table_name,
    record_id,
    action,
    old_values,
    new_values,
    performed_by,
    context,
    ip_address,
    user_agent
  ) VALUES (
    'profiles_payments_access',
    COALESCE(NEW.id, OLD.id),
    TG_OP,
    CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP != 'DELETE' THEN to_jsonb(NEW) ELSE NULL END,
    auth.uid(),
    jsonb_build_object(
      'source', 'profiles_payments_trigger',
      'authorized_backend', is_authorized_edge_function(),
      'current_role', current_setting('role', true),
      'sensitive_data_access', true,
      'security_level', 'CRITICAL',
      'validation_passed', CASE 
        WHEN TG_OP = 'INSERT' AND NEW.profiles_id != auth.uid() AND NOT is_admin() THEN false
        ELSE true
      END,
      'timestamp', now()
    ),
    (current_setting('request.headers', true)::json ->> 'x-real-ip')::inet,
    current_setting('request.headers', true)::json ->> 'user-agent'
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$function$;