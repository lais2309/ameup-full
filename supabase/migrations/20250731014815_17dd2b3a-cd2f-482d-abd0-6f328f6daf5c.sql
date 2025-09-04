-- Create RLS policies for admins to manage suppliers

-- Política para permitir administradores atualizarem qualquer fornecedor
CREATE POLICY "Admins can update any supplier" ON public.suppliers
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Política para permitir administradores excluírem qualquer fornecedor  
CREATE POLICY "Admins can delete any supplier" ON public.suppliers
FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Verificar se precisamos de política similar para suppliers_product (para exclusão de produtos)
-- Política para permitir administradores excluírem produtos de qualquer fornecedor
CREATE POLICY "Admins can delete any supplier product" ON public.suppliers_product
FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  )
);