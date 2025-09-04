-- Corrigir políticas RLS da tabela event_simulations para maior segurança
-- Remover políticas existentes que permitem acesso anônimo

-- Política para visualização - apenas próprios dados ou dados públicos se anônimo
DROP POLICY IF EXISTS "Users can view accessible event simulations" ON public.event_simulations;

CREATE POLICY "Users can view their own simulations" 
ON public.event_simulations 
FOR SELECT 
USING (
  auth.uid() IS NOT NULL AND user_id = auth.uid()
);

-- Política para criação - apenas para usuários autenticados
DROP POLICY IF EXISTS "Users can create event simulations" ON public.event_simulations;

CREATE POLICY "Users can create their own simulations" 
ON public.event_simulations 
FOR INSERT 
WITH CHECK (
  auth.uid() IS NOT NULL AND user_id = auth.uid()
);

-- Política para atualização - apenas próprios dados
DROP POLICY IF EXISTS "Users can update accessible event simulations" ON public.event_simulations;

CREATE POLICY "Users can update their own simulations" 
ON public.event_simulations 
FOR UPDATE 
USING (
  auth.uid() IS NOT NULL AND user_id = auth.uid()
) 
WITH CHECK (
  auth.uid() IS NOT NULL AND user_id = auth.uid()
);

-- Política para deleção - apenas próprios dados
DROP POLICY IF EXISTS "Users can delete their own event simulations" ON public.event_simulations;

CREATE POLICY "Users can delete their own simulations" 
ON public.event_simulations 
FOR DELETE 
USING (
  auth.uid() IS NOT NULL AND user_id = auth.uid()
);