-- Criar política RLS de INSERT para audit_logs
-- Permite usuários autenticados inserir seus próprios logs e admins inserir qualquer log

CREATE POLICY "Users can insert their own audit logs" ON public.audit_logs
FOR INSERT 
TO authenticated
WITH CHECK (
  -- Usuário pode inserir logs onde ele é o performer
  performed_by = auth.uid()
  OR
  -- Admins podem inserir logs para qualquer usuário
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);