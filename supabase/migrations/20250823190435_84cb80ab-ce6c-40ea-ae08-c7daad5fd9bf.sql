-- Criar tabela profiles_payments para armazenar informações de pagamento
CREATE TABLE public.profiles_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  holder_name TEXT,
  holder_tax_id TEXT,
  profiles_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  last_four_numers INTEGER,
  validate TEXT,
  installments INTEGER,
  status TEXT DEFAULT 'ativo',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- Habilitar RLS
ALTER TABLE public.profiles_payments ENABLE ROW LEVEL SECURITY;

-- Políticas de segurança
CREATE POLICY "Users can view their own payment data" 
ON public.profiles_payments 
FOR SELECT 
USING (profiles_id = auth.uid());

CREATE POLICY "Users can insert their own payment data" 
ON public.profiles_payments 
FOR INSERT 
WITH CHECK (profiles_id = auth.uid());

CREATE POLICY "Users can update their own payment data" 
ON public.profiles_payments 
FOR UPDATE 
USING (profiles_id = auth.uid());

-- Trigger para atualizar updated_at automaticamente
CREATE TRIGGER update_profiles_payments_updated_at
BEFORE UPDATE ON public.profiles_payments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();