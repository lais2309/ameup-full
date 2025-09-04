-- Adicionar policy para permitir que admins atualizem taxas do checkout
CREATE POLICY "Admins can update tax checkout data" 
ON public.tax_checkout 
FOR UPDATE 
USING (is_admin())
WITH CHECK (is_admin());