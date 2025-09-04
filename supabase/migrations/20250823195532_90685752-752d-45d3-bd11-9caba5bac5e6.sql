-- Corrigir a coluna created_at na tabela profiles_payments
-- Adicionar DEFAULT now() para garantir que sempre tenha um valor

ALTER TABLE public.profiles_payments 
ALTER COLUMN created_at SET DEFAULT now();

-- Garantir que a coluna seja NOT NULL com default
UPDATE public.profiles_payments 
SET created_at = now() 
WHERE created_at IS NULL;