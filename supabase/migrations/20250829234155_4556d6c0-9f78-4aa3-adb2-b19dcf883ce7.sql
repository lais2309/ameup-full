-- Fix RLS policy to avoid UUID casting issues
DROP POLICY IF EXISTS "Suppliers can view events where they are selected" ON public.events;
DROP POLICY IF EXISTS "Suppliers can update status of their assigned events" ON public.events;

-- Create improved RLS policy using proper JSON path operations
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
      -- Use proper JSON contains operation instead of text matching
      selected_suppliers @> jsonb_build_object('buffet', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      selected_suppliers @> jsonb_build_object('descartaveis', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      selected_suppliers @> jsonb_build_object('decoracao', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      selected_suppliers @> jsonb_build_object('doces', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      selected_suppliers @> jsonb_build_object('bolo', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      -- Also check legacy structure with supplier_id
      selected_suppliers::text LIKE '%"supplier_id":"' || s.id::text || '"%'
    )
  )
);

-- Create similar policy for updates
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
      -- Use proper JSON contains operation instead of text matching
      selected_suppliers @> jsonb_build_object('buffet', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      selected_suppliers @> jsonb_build_object('descartaveis', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      selected_suppliers @> jsonb_build_object('decoracao', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      selected_suppliers @> jsonb_build_object('doces', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      selected_suppliers @> jsonb_build_object('bolo', jsonb_build_array(jsonb_build_object('id', s.id::text))) OR
      -- Also check legacy structure with supplier_id
      selected_suppliers::text LIKE '%"supplier_id":"' || s.id::text || '"%'
    )
  )
);