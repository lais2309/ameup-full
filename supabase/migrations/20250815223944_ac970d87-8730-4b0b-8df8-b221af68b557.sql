-- Criar política para fornecedores visualizarem dados básicos dos clientes de seus eventos
CREATE POLICY "Suppliers can view client profiles for their events"
ON profiles FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM events 
    WHERE events.user_id = profiles.id 
    AND EXISTS (
      SELECT 1 FROM suppliers 
      WHERE suppliers.user_id = auth.uid() 
      AND suppliers.is_approved = true
      AND (events.selected_suppliers)::text LIKE '%' || suppliers.id || '%'
    )
  )
);