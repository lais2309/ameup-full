CREATE OR REPLACE FUNCTION get_supplier_change_alerts(supplier_user_id UUID)
RETURNS TABLE(
  event_id UUID,
  event_code TEXT,
  client_name TEXT,
  order_number TEXT,
  change_type TEXT,
  before_value TEXT,
  after_value TEXT,
  created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  supplier_id UUID;
BEGIN
  -- Buscar o ID do supplier baseado no user_id
  SELECT id INTO supplier_id 
  FROM suppliers 
  WHERE user_id = supplier_user_id 
    AND is_approved = true 
    AND is_active = true;
    
  IF supplier_id IS NULL THEN
    RETURN;
  END IF;
  
  RETURN QUERY
  SELECT 
    e.id as event_id,
    e.event_code,
    p.full_name as client_name,
    supplier_data->>'order_number' as order_number,
    CASE 
      WHEN change_item->>'type' = 'hours' THEN 'hours'
      WHEN change_item->>'type' = 'guests' THEN 'guests'
      ELSE change_item->>'type'
    END as change_type,
    change_item->>'before_value' as before_value,
    change_item->>'after_value' as after_value,
    (change_item->>'created_at')::TIMESTAMP WITH TIME ZONE as created_at
  FROM events e
  LEFT JOIN profiles p ON p.id = e.user_id
  CROSS JOIN jsonb_array_elements(e.delivery_supplier) as supplier_data
  CROSS JOIN LATERAL (
    CASE 
      WHEN jsonb_typeof(supplier_data->'changes') = 'array' THEN
        jsonb_array_elements(supplier_data->'changes')
      WHEN jsonb_typeof(supplier_data->'changes') = 'object' THEN
        jsonb_build_array(supplier_data->'changes')
      ELSE
        jsonb_build_array()::jsonb
    END
  ) as change_item
  WHERE supplier_data->>'supplier_id' = supplier_id::text
    AND (supplier_data->'changes' IS NOT NULL)
    AND e.status IN ('programado', 'redimensionado', 'reprogramado')
  ORDER BY (change_item->>'created_at')::TIMESTAMP WITH TIME ZONE DESC;
END;
$$;