-- Phase 1: Database Optimizations - Create efficient database functions and indexes

-- Function 1: Get supplier product counts across all categories in a single call
CREATE OR REPLACE FUNCTION public.get_supplier_product_counts(supplier_uuid UUID)
RETURNS TABLE(category TEXT, count BIGINT) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  RETURN QUERY
  SELECT 'buffet'::TEXT, COALESCE(
    (SELECT COUNT(*) FROM suppliers_product WHERE supplier_id = supplier_uuid AND is_active = true), 0::BIGINT
  )
  UNION ALL
  SELECT 'descartaveis'::TEXT, COALESCE(
    (SELECT COUNT(*) FROM disposable_products WHERE supplier_id = supplier_uuid), 0::BIGINT
  )
  UNION ALL
  SELECT 'decoracao'::TEXT, COALESCE(
    (SELECT COUNT(*) FROM decoration_products WHERE supplier_id = supplier_uuid), 0::BIGINT
  )
  UNION ALL
  SELECT 'doces'::TEXT, COALESCE(
    (SELECT COUNT(*) FROM candy_products WHERE supplier_id = supplier_uuid), 0::BIGINT
  )
  UNION ALL
  SELECT 'bolo'::TEXT, COALESCE(
    (SELECT COUNT(*) FROM cake_decorations WHERE supplier_id = supplier_uuid) +
    (SELECT COUNT(*) FROM cake_fillings WHERE supplier_id = supplier_uuid) +
    (SELECT COUNT(*) FROM cake_flavors WHERE supplier_id = supplier_uuid) +
    (SELECT COUNT(*) FROM cake_sizes WHERE supplier_id = supplier_uuid), 0::BIGINT
  );
END;
$$;

-- Function 2: Get supplier events with metrics and revenue calculation
CREATE OR REPLACE FUNCTION public.get_supplier_events_with_metrics(
  supplier_uuid UUID,
  supplier_name TEXT DEFAULT NULL
)
RETURNS TABLE(
  event_id UUID,
  event_code TEXT,
  event_date DATE,
  guest_count INTEGER,
  selected_suppliers JSONB,
  party_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  total_value NUMERIC,
  payment_method TEXT,
  status TEXT,
  delivery_supplier JSONB,
  client_full_name TEXT,
  calculated_revenue NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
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
        -- Match by supplier ID (optimized structure)
        (item->>'id')::UUID = supplier_uuid OR
        -- Match by supplier_id (legacy structure)
        (item->>'supplier_id')::UUID = supplier_uuid OR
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
      -- Check if supplier exists in any category of selected_suppliers
      EXISTS (
        SELECT 1 
        FROM jsonb_each(e.selected_suppliers) AS categories(key, category_items)
        WHERE jsonb_typeof(category_items) = 'array'
          AND EXISTS (
            SELECT 1 
            FROM jsonb_array_elements(category_items) AS item
            WHERE (
              (item->>'id')::UUID = supplier_uuid OR
              (item->>'supplier_id')::UUID = supplier_uuid OR
              (item->'suppliers'->>'name') = supplier_name OR
              (item->'supplier'->>'name') = supplier_name
            )
          )
      )
    )
  ORDER BY e.created_at DESC;
END;
$$;

-- Function 3: Get conversation metrics and unread counts efficiently
CREATE OR REPLACE FUNCTION public.get_conversation_metrics(user_uuid UUID)
RETURNS TABLE(
  conversation_id UUID,
  event_id UUID,
  supplier_id UUID,
  client_id UUID,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE,
  last_message_at TIMESTAMP WITH TIME ZONE,
  client_unread_count INTEGER,
  supplier_unread_count INTEGER,
  status TEXT,
  supplier_name TEXT,
  supplier_logo TEXT,
  event_code TEXT,
  event_date DATE,
  client_name TEXT,
  total_messages BIGINT,
  last_message_content TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id,
    c.event_id,
    c.supplier_id,
    c.client_id,
    c.created_at,
    c.updated_at,
    c.last_message_at,
    c.client_unread_count,
    c.supplier_unread_count,
    c.status,
    s.name,
    s.logo_url,
    e.event_code,
    e.event_date,
    p.full_name,
    COALESCE(msg_counts.total_messages, 0),
    msg_counts.last_content
  FROM conversations c
  LEFT JOIN suppliers s ON c.supplier_id = s.id
  LEFT JOIN events e ON c.event_id = e.id  
  LEFT JOIN profiles p ON c.client_id = p.id
  LEFT JOIN LATERAL (
    SELECT 
      COUNT(*) as total_messages,
      (SELECT content FROM messages m2 
       WHERE m2.conversation_id = c.id 
       ORDER BY m2.created_at DESC LIMIT 1) as last_content
    FROM messages m 
    WHERE m.conversation_id = c.id
  ) msg_counts ON true
  WHERE c.status = 'active'
    AND (c.client_id = user_uuid OR 
         EXISTS (SELECT 1 FROM suppliers WHERE id = c.supplier_id AND user_id = user_uuid))
  ORDER BY c.last_message_at DESC NULLS LAST;
END;
$$;

-- Function 4: Batch update conversation read status
CREATE OR REPLACE FUNCTION public.batch_mark_conversations_read(
  conversation_ids UUID[],
  user_uuid UUID,
  is_supplier BOOLEAN DEFAULT false
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  IF is_supplier THEN
    UPDATE conversations 
    SET supplier_unread_count = 0,
        updated_at = now()
    WHERE id = ANY(conversation_ids)
      AND EXISTS (SELECT 1 FROM suppliers WHERE id = conversations.supplier_id AND user_id = user_uuid);
  ELSE
    UPDATE conversations 
    SET client_unread_count = 0,
        updated_at = now()
    WHERE id = ANY(conversation_ids)
      AND client_id = user_uuid;
  END IF;
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$;

-- Composite Indexes for Performance Optimization

-- Index for events supplier lookup (GIN for JSON operations)
CREATE INDEX IF NOT EXISTS idx_events_selected_suppliers_gin 
ON events USING gin(selected_suppliers);

-- Index for events filtering by supplier and date
CREATE INDEX IF NOT EXISTS idx_events_supplier_date_lookup 
ON events(user_id, event_date, status) WHERE selected_suppliers IS NOT NULL;

-- Index for conversations with all commonly filtered fields
CREATE INDEX IF NOT EXISTS idx_conversations_user_activity 
ON conversations(client_id, supplier_id, event_id, status, last_message_at DESC NULLS LAST);

-- Index for messages by conversation and read status
CREATE INDEX IF NOT EXISTS idx_messages_conversation_read 
ON messages(conversation_id, created_at DESC, is_read);

-- Index for supplier products by supplier and status
CREATE INDEX IF NOT EXISTS idx_suppliers_product_active 
ON suppliers_product(supplier_id, is_active, category) WHERE is_active = true;

-- Index for disposable products by supplier
CREATE INDEX IF NOT EXISTS idx_disposable_products_supplier 
ON disposable_products(supplier_id) WHERE supplier_id IS NOT NULL;

-- Index for decoration products by supplier  
CREATE INDEX IF NOT EXISTS idx_decoration_products_supplier 
ON decoration_products(supplier_id) WHERE supplier_id IS NOT NULL;

-- Index for candy products by supplier
CREATE INDEX IF NOT EXISTS idx_candy_products_supplier 
ON candy_products(supplier_id) WHERE supplier_id IS NOT NULL;

-- Indexes for cake-related tables by supplier
CREATE INDEX IF NOT EXISTS idx_cake_decorations_supplier 
ON cake_decorations(supplier_id) WHERE supplier_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_cake_fillings_supplier 
ON cake_fillings(supplier_id) WHERE supplier_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_cake_flavors_supplier 
ON cake_flavors(supplier_id) WHERE supplier_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_cake_sizes_supplier 
ON cake_sizes(supplier_id) WHERE supplier_id IS NOT NULL;

-- Index for suppliers by user_id and approval status
CREATE INDEX IF NOT EXISTS idx_suppliers_user_approved 
ON suppliers(user_id, is_approved) WHERE is_approved = true;