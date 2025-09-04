-- Ajustar políticas RLS para event_simulations para suportar usuários logados e anônimos

-- Primeiro, remover as políticas existentes que podem estar causando conflito
DROP POLICY IF EXISTS "Anonymous users can create event simulations" ON public.event_simulations;
DROP POLICY IF EXISTS "Users can manage their own event simulations" ON public.event_simulations;

-- Criar política mais robusta para inserção
CREATE POLICY "Users can create event simulations" 
ON public.event_simulations 
FOR INSERT 
WITH CHECK (
  -- Usuários autenticados: user_id deve ser o próprio usuário
  (auth.uid() IS NOT NULL AND user_id = auth.uid()) OR
  -- Usuários anônimos: user_id deve ser NULL
  (auth.uid() IS NULL AND user_id IS NULL)
);

-- Política para visualização
CREATE POLICY "Users can view accessible event simulations" 
ON public.event_simulations 
FOR SELECT 
USING (
  -- Admins podem ver tudo
  is_admin() OR
  -- Usuários autenticados podem ver suas próprias simulações
  (auth.uid() IS NOT NULL AND user_id = auth.uid()) OR
  -- Simulações anônimas são visíveis (mas com validação de sessão no código)
  (user_id IS NULL)
);

-- Política para atualização
CREATE POLICY "Users can update their own event simulations" 
ON public.event_simulations 
FOR UPDATE 
USING (
  is_admin() OR
  (auth.uid() IS NOT NULL AND user_id = auth.uid())
)
WITH CHECK (
  is_admin() OR
  (auth.uid() IS NOT NULL AND user_id = auth.uid())
);

-- Política para exclusão
CREATE POLICY "Users can delete their own event simulations" 
ON public.event_simulations 
FOR DELETE 
USING (
  is_admin() OR
  (auth.uid() IS NOT NULL AND user_id = auth.uid())
);