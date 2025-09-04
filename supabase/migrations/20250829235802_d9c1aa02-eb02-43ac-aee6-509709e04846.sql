-- Fix revenue calculation in get_supplier_events_with_metrics function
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
    -- Improved revenue calculation with better JSON parsing
    COALESCE(
      (
        WITH supplier_items AS (
          SELECT 
            item,
            CASE 
              -- Extract totalPrice if available
              WHEN (item->>'totalPrice') IS NOT NULL AND (item->>'totalPrice') != '' 
              THEN (item->>'totalPrice')::NUMERIC
              
              -- Calculate from pricePerPerson * guest count
              WHEN (item->>'pricePerPerson') IS NOT NULL AND (item->>'pricePerPerson') != ''
              THEN (item->>'pricePerPerson')::NUMERIC * COALESCE(e.guest_count, 1)
              
              -- Calculate from price * quantity
              WHEN (item->>'price') IS NOT NULL AND (item->>'price') != ''
              THEN (item->>'price')::NUMERIC * COALESCE((item->>'quantity')::INTEGER, 1)
              
              -- Try to extract from nested pricing structures
              WHEN (item->'pricing'->>'total') IS NOT NULL 
              THEN (item->'pricing'->>'total')::NUMERIC
              
              WHEN (item->'pricing'->>'totalPrice') IS NOT NULL 
              THEN (item->'pricing'->>'totalPrice')::NUMERIC
              
              ELSE 0
            END as item_revenue
          FROM (
            -- Extract all items from all categories
            SELECT jsonb_array_elements(category_items) as item
            FROM jsonb_each(e.selected_suppliers) AS categories(key, category_items)
            WHERE jsonb_typeof(category_items) = 'array'
          ) all_items
          WHERE (
            -- Match by supplier UUID (primary method)
            (
              (item->>'id') IS NOT NULL 
              AND LENGTH(item->>'id') >= 30 
              AND (item->>'id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              AND (item->>'id')::UUID = supplier_uuid
            ) OR
            (
              (item->>'supplier_id') IS NOT NULL 
              AND LENGTH(item->>'supplier_id') >= 30 
              AND (item->>'supplier_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              AND (item->>'supplier_id')::UUID = supplier_uuid
            ) OR
            -- Match by supplier name (fallback for legacy data)
            (supplier_name IS NOT NULL AND (
              (item->'supplier'->>'name') = supplier_name OR
              (item->'suppliers'->>'name') = supplier_name OR
              (item->>'supplierName') = supplier_name
            ))
          )
        )
        SELECT COALESCE(SUM(item_revenue), 0) FROM supplier_items
      ), 0::NUMERIC
    ) AS calculated_revenue
  FROM events e
  LEFT JOIN profiles p ON e.user_id = p.id
  WHERE e.selected_suppliers IS NOT NULL 
    AND e.selected_suppliers != '{}'::jsonb
    AND (
      -- Check if supplier exists in any category with improved matching
      EXISTS (
        SELECT 1 
        FROM jsonb_each(e.selected_suppliers) AS categories(key, category_items)
        WHERE jsonb_typeof(category_items) = 'array'
          AND EXISTS (
            SELECT 1 
            FROM jsonb_array_elements(category_items) AS item
            WHERE (
              -- UUID matching with regex validation
              (
                (item->>'id') IS NOT NULL 
                AND LENGTH(item->>'id') >= 30 
                AND (item->>'id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                AND (item->>'id')::UUID = supplier_uuid
              ) OR
              (
                (item->>'supplier_id') IS NOT NULL 
                AND LENGTH(item->>'supplier_id') >= 30 
                AND (item->>'supplier_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                AND (item->>'supplier_id')::UUID = supplier_uuid
              ) OR
              -- Name matching for legacy data
              (supplier_name IS NOT NULL AND (
                (item->'supplier'->>'name') = supplier_name OR
                (item->'suppliers'->>'name') = supplier_name OR
                (item->>'supplierName') = supplier_name
              ))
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