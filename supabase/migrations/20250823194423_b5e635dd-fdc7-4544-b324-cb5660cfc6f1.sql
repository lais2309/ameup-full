-- Primeiro, vamos corrigir a estrutura da tabela profiles_payments
-- Atualizar profiles_id para NOT NULL e adicionar foreign key
ALTER TABLE public.profiles_payments 
  ALTER COLUMN profiles_id SET NOT NULL,
  ADD CONSTRAINT profiles_payments_profiles_id_fkey 
    FOREIGN KEY (profiles_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Corrigir o tipo de last_four_numers para integer
ALTER TABLE public.profiles_payments 
  ALTER COLUMN last_four_numers TYPE integer USING last_four_numers::integer,
  ALTER COLUMN installments TYPE integer USING installments::integer;

-- Adicionar trigger para updated_at se não existir
CREATE OR REPLACE FUNCTION update_profiles_payments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Criar trigger se não existir
DROP TRIGGER IF EXISTS update_profiles_payments_updated_at_trigger ON public.profiles_payments;
CREATE TRIGGER update_profiles_payments_updated_at_trigger
    BEFORE UPDATE ON public.profiles_payments
    FOR EACH ROW
    EXECUTE FUNCTION update_profiles_payments_updated_at();

-- Habilitar RLS se não estiver habilitado
ALTER TABLE public.profiles_payments ENABLE ROW LEVEL SECURITY;

-- Criar políticas RLS para profiles_payments
-- Política SELECT: usuário pode ver seus próprios dados de pagamento
DROP POLICY IF EXISTS "Users can view their own payment data" ON public.profiles_payments;
CREATE POLICY "Users can view their own payment data"
ON public.profiles_payments
FOR SELECT
USING (auth.uid() = profiles_id);

-- Política INSERT: usuário pode inserir seus próprios dados de pagamento
DROP POLICY IF EXISTS "Users can insert their own payment data" ON public.profiles_payments;
CREATE POLICY "Users can insert their own payment data"
ON public.profiles_payments
FOR INSERT
WITH CHECK (auth.uid() = profiles_id);

-- Política UPDATE: usuário pode atualizar seus próprios dados de pagamento
DROP POLICY IF EXISTS "Users can update their own payment data" ON public.profiles_payments;
CREATE POLICY "Users can update their own payment data"
ON public.profiles_payments
FOR UPDATE
USING (auth.uid() = profiles_id)
WITH CHECK (auth.uid() = profiles_id);

-- Política DELETE: usuário pode deletar seus próprios dados de pagamento
DROP POLICY IF EXISTS "Users can delete their own payment data" ON public.profiles_payments;
CREATE POLICY "Users can delete their own payment data"
ON public.profiles_payments
FOR DELETE
USING (auth.uid() = profiles_id);

-- Política para admins (se existir função is_admin)
DROP POLICY IF EXISTS "Admins can manage all payment data" ON public.profiles_payments;
CREATE POLICY "Admins can manage all payment data"
ON public.profiles_payments
FOR ALL
USING (is_admin())
WITH CHECK (is_admin());