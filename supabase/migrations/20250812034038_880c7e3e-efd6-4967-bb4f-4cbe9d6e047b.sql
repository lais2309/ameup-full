-- Remover a política existente
DROP POLICY IF EXISTS "Allow select for anonymous and authenticated users" ON public.event_simulations;

-- Criar nova política que permite vinculação de simulações anônimas
CREATE POLICY "Allow select for anonymous and authenticated users" ON public.event_simulations
FOR SELECT USING (
  -- Usuários anônimos podem ver suas próprias simulações
  (auth.uid() IS NULL AND session_info ->> 'sessionId' = current_setting('request.headers')::json ->> 'x-session-id') OR
  -- Usuários logados podem ver suas próprias simulações
  (auth.uid() IS NOT NULL AND user_id = auth.uid()) OR
  -- Usuários logados podem ver simulações anônimas recentes (para vinculação)
  (auth.uid() IS NOT NULL AND user_id IS NULL AND created_at > now() - interval '1 hour')
);