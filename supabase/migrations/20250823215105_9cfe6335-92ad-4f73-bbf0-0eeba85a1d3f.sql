-- Remover políticas existentes da tabela profiles_payments
DROP POLICY IF EXISTS "Admins can manage all payment data" ON public.profiles_payments;
DROP POLICY IF EXISTS "Users can delete their own payment data" ON public.profiles_payments;
DROP POLICY IF EXISTS "Users can insert their own payment data" ON public.profiles_payments;
DROP POLICY IF EXISTS "Users can update their own payment data" ON public.profiles_payments;
DROP POLICY IF EXISTS "Users can view their own payment data" ON public.profiles_payments;

-- Criar novas políticas ultra-restritivas para profiles_payments
-- Somente usuários logados podem acessar seus próprios dados OU edge functions autorizadas da AmeUp

-- Policy para SELECT: usuários logados veem apenas seus dados OU backend autorizado
CREATE POLICY "Restricted access to user payment data - SELECT" 
ON public.profiles_payments 
FOR SELECT 
USING (
  -- Usuário logado vê apenas seus próprios dados
  (auth.uid() IS NOT NULL AND auth.uid() = profiles_id) 
  OR 
  -- OU edge functions autorizadas da AmeUp (com service role)
  (
    (current_setting('role') = 'service_role' OR current_setting('role') = 'supabase_admin') 
    AND is_authorized_edge_function()
  )
  OR
  -- OU admins
  is_admin()
);

-- Policy para INSERT: usuários logados podem inserir apenas seus dados OU backend autorizado
CREATE POLICY "Restricted access to user payment data - INSERT" 
ON public.profiles_payments 
FOR INSERT 
WITH CHECK (
  -- Usuário logado pode inserir apenas para si mesmo
  (auth.uid() IS NOT NULL AND auth.uid() = profiles_id)
  OR 
  -- OU edge functions autorizadas da AmeUp
  (
    (current_setting('role') = 'service_role' OR current_setting('role') = 'supabase_admin') 
    AND is_authorized_edge_function()
  )
  OR
  -- OU admins
  is_admin()
);

-- Policy para UPDATE: usuários logados podem atualizar apenas seus dados OU backend autorizado
CREATE POLICY "Restricted access to user payment data - UPDATE" 
ON public.profiles_payments 
FOR UPDATE 
USING (
  -- Usuário logado pode atualizar apenas seus próprios dados
  (auth.uid() IS NOT NULL AND auth.uid() = profiles_id)
  OR 
  -- OU edge functions autorizadas da AmeUp
  (
    (current_setting('role') = 'service_role' OR current_setting('role') = 'supabase_admin') 
    AND is_authorized_edge_function()
  )
  OR
  -- OU admins
  is_admin()
)
WITH CHECK (
  -- Mesmo check para os dados atualizados
  (auth.uid() IS NOT NULL AND auth.uid() = profiles_id)
  OR 
  (
    (current_setting('role') = 'service_role' OR current_setting('role') = 'supabase_admin') 
    AND is_authorized_edge_function()
  )
  OR
  is_admin()
);

-- Policy para DELETE: usuários logados podem deletar apenas seus dados OU backend autorizado
CREATE POLICY "Restricted access to user payment data - DELETE" 
ON public.profiles_payments 
FOR DELETE 
USING (
  -- Usuário logado pode deletar apenas seus próprios dados
  (auth.uid() IS NOT NULL AND auth.uid() = profiles_id)
  OR 
  -- OU edge functions autorizadas da AmeUp
  (
    (current_setting('role') = 'service_role' OR current_setting('role') = 'supabase_admin') 
    AND is_authorized_edge_function()
  )
  OR
  -- OU admins
  is_admin()
);

-- Criar trigger para log de auditoria específico para profiles_payments
CREATE OR REPLACE FUNCTION public.log_profiles_payments_access()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  -- Log específico para acessos a dados de pagamento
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
      'headers', current_setting('request.headers', true),
      'sensitive_data_access', true
    ),
    (current_setting('request.headers', true)::json ->> 'x-real-ip')::inet
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$function$;

-- Aplicar trigger para INSERT, UPDATE e DELETE em profiles_payments
CREATE TRIGGER profiles_payments_access_log
  AFTER INSERT OR UPDATE OR DELETE ON public.profiles_payments
  FOR EACH ROW
  EXECUTE FUNCTION public.log_profiles_payments_access();