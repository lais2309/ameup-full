-- Drop existing supplier policies for events table
DROP POLICY IF EXISTS "Suppliers can update status of their assigned events" ON public.events;
DROP POLICY IF EXISTS "Suppliers can view events where they are selected" ON public.events;

-- Create corrected policy for suppliers to view events where they are selected
CREATE POLICY "Suppliers can view events where they are selected" ON public.events
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM suppliers s
    WHERE s.user_id = auth.uid() 
    AND s.is_approved = true 
    AND (
      -- Check for salgados category (was buffet)
      events.selected_suppliers @> jsonb_build_object('salgados', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      -- Check for doces category  
      events.selected_suppliers @> jsonb_build_object('doces', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      -- Check for decoracao category
      events.selected_suppliers @> jsonb_build_object('decoracao', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      -- Check for descartaveis category
      events.selected_suppliers @> jsonb_build_object('descartaveis', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      -- Fallback for supplier_id pattern matching in any structure
      events.selected_suppliers::text LIKE '%"supplier_id":"' || s.id::text || '"%'
    )
  )
);

-- Create corrected policy for suppliers to update status of their assigned events
CREATE POLICY "Suppliers can update status of their assigned events" ON public.events
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM suppliers s
    WHERE s.user_id = auth.uid() 
    AND s.is_approved = true 
    AND (
      -- Check for salgados category (was buffet)
      events.selected_suppliers @> jsonb_build_object('salgados', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      -- Check for doces category  
      events.selected_suppliers @> jsonb_build_object('doces', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      -- Check for decoracao category
      events.selected_suppliers @> jsonb_build_object('decoracao', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      -- Check for descartaveis category
      events.selected_suppliers @> jsonb_build_object('descartaveis', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      -- Fallback for supplier_id pattern matching in any structure
      events.selected_suppliers::text LIKE '%"supplier_id":"' || s.id::text || '"%'
    )
  )
);