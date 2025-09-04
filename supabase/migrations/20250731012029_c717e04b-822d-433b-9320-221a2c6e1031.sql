-- Primeiro, remover a política existente
DROP POLICY IF EXISTS "Suppliers can manage their own products" ON public.suppliers_product;

-- Criar nova política que permite tanto fornecedores quanto admins
CREATE POLICY "Suppliers and admins can manage products" ON public.suppliers_product
FOR ALL 
USING (
  -- Fornecedor pode gerenciar seus próprios produtos
  EXISTS (
    SELECT 1 FROM public.suppliers 
    WHERE suppliers.id = suppliers_product.supplier_id 
    AND suppliers.user_id = auth.uid()
  )
  OR
  -- Admins podem gerenciar todos os produtos
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
)
WITH CHECK (
  -- Mesma lógica para inserção/atualização
  EXISTS (
    SELECT 1 FROM public.suppliers 
    WHERE suppliers.id = suppliers_product.supplier_id 
    AND suppliers.user_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);