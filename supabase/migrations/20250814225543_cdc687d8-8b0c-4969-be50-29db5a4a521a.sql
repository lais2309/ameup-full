-- Create policy for suppliers to view events where they are selected
CREATE POLICY "Suppliers can view events where they are selected"
ON public.events
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM suppliers s 
    WHERE s.user_id = auth.uid() 
    AND s.is_approved = true
    AND (
      selected_suppliers::text ILIKE '%' || s.id::text || '%'
    )
  )
);