
-- Add a function to update delivery_supplier JSON data with date_delivery field
CREATE OR REPLACE FUNCTION update_delivery_supplier_date(
  event_id UUID,
  supplier_id UUID,
  delivery_date DATE
) RETURNS VOID AS $$
BEGIN
  UPDATE events 
  SET delivery_supplier = (
    SELECT jsonb_agg(
      CASE 
        WHEN (supplier_data->>'supplier_id')::UUID = supplier_id 
        THEN supplier_data || jsonb_build_object('date_delivery', delivery_date)
        ELSE supplier_data
      END
    )
    FROM jsonb_array_elements(delivery_supplier) AS supplier_data
  )
  WHERE id = event_id;
END;
$$ LANGUAGE plpgsql;

-- Update existing events to add date_delivery field for supplier 55149252-099b-42ea-a5a5-b3a60750ddc2
UPDATE events 
SET delivery_supplier = (
  SELECT jsonb_agg(
    CASE 
      WHEN (supplier_data->>'supplier_id')::UUID = '55149252-099b-42ea-a5a5-b3a60750ddc2'::UUID
      THEN supplier_data || jsonb_build_object('date_delivery', CURRENT_DATE + INTERVAL '2 days')
      ELSE supplier_data
    END
  )
  FROM jsonb_array_elements(delivery_supplier) AS supplier_data
)
WHERE delivery_supplier IS NOT NULL 
  AND jsonb_typeof(delivery_supplier) = 'array'
  AND EXISTS (
    SELECT 1 
    FROM jsonb_array_elements(delivery_supplier) AS supplier_data
    WHERE (supplier_data->>'supplier_id')::UUID = '55149252-099b-42ea-a5a5-b3a60750ddc2'::UUID
  );
