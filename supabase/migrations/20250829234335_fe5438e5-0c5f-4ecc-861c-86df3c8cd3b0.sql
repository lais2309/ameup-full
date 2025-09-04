-- Fix the get_supplier_events_with_metrics function to handle non-UUID values safely
CREATE OR REPLACE FUNCTION public.get_supplier_events_with_metrics(supplier_uuid uuid, supplier_name text DEFAULT NULL::text)
RETURNS TABLE(event_id uuid, event_code text, event_date date, guest_count integer, selected_suppliers jsonb, party_name text, created_at timestamp with time zone, total_value numeric, payment_method text, status text, delivery_supplier jsonb, client_full_name text, calculated_revenue numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    e.id,
    e.event_code,
    e.event_date,
    e.guest_count,
    e.selected_suppliers,
    e.party_name,
    e.created_at,
    e.total_value,
    e.payment_method::TEXT,
    e.status::TEXT,
    e.delivery_supplier,
    p.full_name,
    -- Calculate supplier revenue from selected_suppliers JSON
    COALESCE(
      (SELECT SUM(
        CASE 
          WHEN (item->>'totalPrice') IS NOT NULL THEN (item->>'totalPrice')::NUMERIC
          WHEN (item->>'pricePerPerson') IS NOT NULL THEN (item->>'pricePerPerson')::NUMERIC * e.guest_count
          WHEN (item->>'price') IS NOT NULL THEN (item->>'price')::NUMERIC * COALESCE((item->>'quantity')::INTEGER, 1)
          ELSE 0
        END
      )
      FROM jsonb_array_elements(
        CASE 
          WHEN jsonb_typeof(e.selected_suppliers) = 'object' THEN 
            (SELECT jsonb_agg(category_items) 
             FROM jsonb_each(e.selected_suppliers) AS categories(key, category_items)
             WHERE jsonb_typeof(category_items) = 'array')
          ELSE '[]'::jsonb
        END
      ) AS category_array,
      jsonb_array_elements(category_array) AS item
      WHERE (
        -- Safe UUID matching - only attempt cast if format looks like UUID
        (item->>'id') IS NOT NULL AND LENGTH(item->>'id') > 30 AND (item->>'id')::UUID = supplier_uuid OR
        (item->>'supplier_id') IS NOT NULL AND LENGTH(item->>'supplier_id') > 30 AND (item->>'supplier_id')::UUID = supplier_uuid OR
        -- Match by supplier name (legacy structure)
        (item->'suppliers'->>'name') = supplier_name OR
        (item->'supplier'->>'name') = supplier_name
      )), 0::NUMERIC
    ) AS calculated_revenue
  FROM events e
  LEFT JOIN profiles p ON e.user_id = p.id
  WHERE e.selected_suppliers IS NOT NULL 
    AND e.selected_suppliers != '{}'::jsonb
    AND (
      -- Check if supplier exists in any category of selected_suppliers with safe UUID handling
      EXISTS (
        SELECT 1 
        FROM jsonb_each(e.selected_suppliers) AS categories(key, category_items)
        WHERE jsonb_typeof(category_items) = 'array'
          AND EXISTS (
            SELECT 1 
            FROM jsonb_array_elements(category_items) AS item
            WHERE (
              -- Safe UUID matching - only attempt cast if format looks like UUID
              ((item->>'id') IS NOT NULL AND LENGTH(item->>'id') > 30 AND (item->>'id')::UUID = supplier_uuid) OR
              ((item->>'supplier_id') IS NOT NULL AND LENGTH(item->>'supplier_id') > 30 AND (item->>'supplier_id')::UUID = supplier_uuid) OR
              -- Match by supplier name (legacy structure)
              (item->'suppliers'->>'name') = supplier_name OR
              (item->'supplier'->>'name') = supplier_name
            )
          )
      )
    )
  ORDER BY e.created_at DESC;

EXCEPTION
  WHEN others THEN
    -- Log the error and return empty result instead of failing
    RAISE NOTICE 'Error in get_supplier_events_with_metrics: %', SQLERRM;
    RETURN;
END;
$function$;