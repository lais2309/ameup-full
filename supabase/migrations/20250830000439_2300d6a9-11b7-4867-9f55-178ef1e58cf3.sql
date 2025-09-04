-- Fix revenue calculation to handle both direct suppliers and buffet suppliers with nested items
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
    -- Enhanced revenue calculation with support for both direct and buffet structures
    COALESCE(
      (
        WITH supplier_items AS (
          SELECT 
            item,
            CASE 
              -- Handle buffet suppliers with nested items array
              WHEN (item ? 'items') AND jsonb_typeof(item->'items') = 'array' 
              THEN (
                SELECT COALESCE(SUM(
                  CASE 
                    WHEN (nested_item->>'totalPrice') IS NOT NULL AND (nested_item->>'totalPrice') != ''
                    THEN (nested_item->>'totalPrice')::NUMERIC
                    
                    WHEN (nested_item->>'pricePerPerson') IS NOT NULL AND (nested_item->>'pricePerPerson') != ''
                    THEN (nested_item->>'pricePerPerson')::NUMERIC * COALESCE(e.guest_count, 1)
                    
                    WHEN (nested_item->>'price') IS NOT NULL AND (nested_item->>'price') != ''
                    THEN (nested_item->>'price')::NUMERIC * COALESCE((nested_item->>'quantity')::INTEGER, 1)
                    
                    ELSE 0
                  END
                ), 0)
                FROM jsonb_array_elements(item->'items') AS nested_item
              )
              
              -- Handle direct suppliers (existing logic)
              WHEN (item->>'totalPrice') IS NOT NULL AND (item->>'totalPrice') != '' 
              THEN (item->>'totalPrice')::NUMERIC
              
              WHEN (item->>'pricePerPerson') IS NOT NULL AND (item->>'pricePerPerson') != ''
              THEN (item->>'pricePerPerson')::NUMERIC * COALESCE(e.guest_count, 1)
              
              WHEN (item->>'price') IS NOT NULL AND (item->>'price') != ''
              THEN (item->>'price')::NUMERIC * COALESCE((item->>'quantity')::INTEGER, 1)
              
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
            -- Enhanced matching for both structures
            (
              -- Direct supplier matching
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
            -- Buffet supplier matching - check if any nested item belongs to this supplier
            (
              (item ? 'items') AND jsonb_typeof(item->'items') = 'array' AND
              EXISTS (
                SELECT 1 FROM jsonb_array_elements(item->'items') AS nested_item
                WHERE (
                  (
                    (nested_item->>'supplier_id') IS NOT NULL 
                    AND LENGTH(nested_item->>'supplier_id') >= 30 
                    AND (nested_item->>'supplier_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                    AND (nested_item->>'supplier_id')::UUID = supplier_uuid
                  ) OR
                  (
                    (nested_item->>'id') IS NOT NULL 
                    AND LENGTH(nested_item->>'id') >= 30 
                    AND (nested_item->>'id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                    AND (nested_item->>'id')::UUID = supplier_uuid
                  ) OR
                  -- Name matching for legacy data
                  (supplier_name IS NOT NULL AND (
                    (nested_item->'supplier'->>'name') = supplier_name OR
                    (nested_item->>'supplierName') = supplier_name
                  ))
                )
              )
            ) OR
            -- Name matching for legacy data (fallback)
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
      -- Enhanced existence check for both structures
      EXISTS (
        SELECT 1 
        FROM jsonb_each(e.selected_suppliers) AS categories(key, category_items)
        WHERE jsonb_typeof(category_items) = 'array'
          AND EXISTS (
            SELECT 1 
            FROM jsonb_array_elements(category_items) AS item
            WHERE (
              -- Direct supplier matching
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
              -- Buffet supplier matching - check nested items
              (
                (item ? 'items') AND jsonb_typeof(item->'items') = 'array' AND
                EXISTS (
                  SELECT 1 FROM jsonb_array_elements(item->'items') AS nested_item
                  WHERE (
                    (
                      (nested_item->>'supplier_id') IS NOT NULL 
                      AND LENGTH(nested_item->>'supplier_id') >= 30 
                      AND (nested_item->>'supplier_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                      AND (nested_item->>'supplier_id')::UUID = supplier_uuid
                    ) OR
                    (
                      (nested_item->>'id') IS NOT NULL 
                      AND LENGTH(nested_item->>'id') >= 30 
                      AND (nested_item->>'id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                      AND (nested_item->>'id')::UUID = supplier_uuid
                    ) OR
                    -- Name matching for legacy data
                    (supplier_name IS NOT NULL AND (
                      (nested_item->'supplier'->>'name') = supplier_name OR
                      (nested_item->>'supplierName') = supplier_name
                    ))
                  )
                )
              ) OR
              -- Name matching for legacy data (fallback)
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
$function$