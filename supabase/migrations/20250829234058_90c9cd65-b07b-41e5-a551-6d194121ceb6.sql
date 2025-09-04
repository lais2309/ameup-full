-- Fix RLS policy for suppliers to properly query JSON structure
DROP POLICY IF EXISTS "Suppliers can view events where they are selected" ON public.events;
DROP POLICY IF EXISTS "Suppliers can update status of their assigned events" ON public.events;

-- Create improved RLS policy for suppliers to view events
CREATE POLICY "Suppliers can view events where they are selected" 
ON public.events 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 
    FROM suppliers s 
    WHERE s.user_id = auth.uid() 
    AND s.is_approved = true 
    AND (
      -- Check if supplier ID exists in any category of selected_suppliers JSON
      selected_suppliers::text LIKE '%"id":"' || s.id::text || '"%' OR
      selected_suppliers::text LIKE '%"supplier_id":"' || s.id::text || '"%'
    )
  )
);

-- Create improved RLS policy for suppliers to update events
CREATE POLICY "Suppliers can update status of their assigned events" 
ON public.events 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 
    FROM suppliers s 
    WHERE s.user_id = auth.uid() 
    AND s.is_approved = true 
    AND (
      -- Check if supplier ID exists in any category of selected_suppliers JSON
      selected_suppliers::text LIKE '%"id":"' || s.id::text || '"%' OR
      selected_suppliers::text LIKE '%"supplier_id":"' || s.id::text || '"%'
    )
  )
);