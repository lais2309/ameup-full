-- Fase 1: Corrigir políticas RLS da tabela event_simulations
-- Remover a política conflitante "Enable all access"
DROP POLICY IF EXISTS "Enable all access" ON public.event_simulations;

-- Fase 2: Adicionar campo session_info para melhor rastreamento de sessões
ALTER TABLE public.event_simulations 
ADD COLUMN IF NOT EXISTS session_info JSONB,
ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending';

-- Fase 4: Criar tabela payment_sessions para rastrear tentativas de pagamento
CREATE TABLE IF NOT EXISTS public.payment_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  simulation_id UUID NOT NULL REFERENCES public.event_simulations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT,
  payment_provider TEXT, -- 'stripe', 'mercadopago', etc
  payment_provider_session_id TEXT,
  amount NUMERIC NOT NULL,
  currency TEXT DEFAULT 'BRL',
  status TEXT DEFAULT 'pending', -- pending, processing, completed, failed, cancelled
  payment_method TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'
);

-- Enable RLS na nova tabela
ALTER TABLE public.payment_sessions ENABLE ROW LEVEL SECURITY;

-- Políticas para payment_sessions
CREATE POLICY "Users can view their own payment sessions" 
ON public.payment_sessions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create payment sessions for their simulations" 
ON public.payment_sessions 
FOR INSERT 
WITH CHECK (
  auth.uid() = user_id AND 
  EXISTS (
    SELECT 1 FROM public.event_simulations 
    WHERE id = simulation_id AND user_id = auth.uid()
  )
);

CREATE POLICY "Admins can manage all payment sessions" 
ON public.payment_sessions 
FOR ALL 
USING (is_admin());

-- Edge functions podem atualizar payment_sessions
CREATE POLICY "Edge functions can update payment sessions" 
ON public.payment_sessions 
FOR UPDATE 
USING (true);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_payment_sessions_simulation_id ON public.payment_sessions(simulation_id);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_user_id ON public.payment_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_status ON public.payment_sessions(status);
CREATE INDEX IF NOT EXISTS idx_event_simulations_session_info ON public.event_simulations USING GIN(session_info);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_payment_sessions_updated_at
  BEFORE UPDATE ON public.payment_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();