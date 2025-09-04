-- Create policy to allow suppliers to update status of events where they are selected
CREATE POLICY "Suppliers can update status of their assigned events" 
ON events FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM suppliers s 
    WHERE s.user_id = auth.uid() 
    AND s.is_approved = true 
    AND events.selected_suppliers::text ILIKE '%' || s.id || '%'
  )
) 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM suppliers s 
    WHERE s.user_id = auth.uid() 
    AND s.is_approved = true 
    AND events.selected_suppliers::text ILIKE '%' || s.id || '%'
  )
);