-- Criar política para permitir leitura pública dos produtos disponíveis
CREATE POLICY "Public can view available products" 
ON public.suppliers_product 
FOR SELECT 
USING (available = true AND is_active = true);