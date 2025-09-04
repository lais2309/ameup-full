-- Corrigir search_path nas funções restantes identificadas pelo linter

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.test_email_sending(recipient_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  success BOOLEAN;
BEGIN
  -- This requires the pg_net extension to be installed
  -- For actual implementation, you'll need to implement the email sending logic
  -- This is just a placeholder function
  
  RAISE NOTICE 'Test email would be sent to: %', recipient_email;
  
  -- Simulate success for now
  success := TRUE;
  
  RETURN success;
END;
$function$;

CREATE OR REPLACE FUNCTION public.remove_special_chars(text)
RETURNS text
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
DECLARE
  result text;
BEGIN
  -- Converter para ASCII (remove acentos)
  result := unaccent($1);
  
  -- Substituir caracteres especiais por equivalentes
  result := regexp_replace(result, '[çÇ]', 'c', 'g');
  
  -- Remover caracteres que não são letras, números ou espaços
  -- Mantém apenas letras, números, espaços e alguns caracteres permitidos como hífen e underscore
  result := regexp_replace(result, '[^a-zA-Z0-9 _-]', '', 'g');
  
  -- Remover espaços múltiplos
  result := regexp_replace(result, '\s+', ' ', 'g');
  
  -- Remover espaços no início e fim
  result := trim(result);
  
  RETURN result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_delivery_supplier_date(event_id uuid, supplier_id uuid, delivery_date date)
RETURNS void
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.import_disposable_products_with_uuid(file_path text, delimiter text DEFAULT ','::text, has_header boolean DEFAULT true)
RETURNS void
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
DECLARE
    copy_command text;
BEGIN
    -- Criar tabela temporária com a mesma estrutura
    CREATE TEMP TABLE temp_import AS
    SELECT * FROM disposable_products WHERE 1=0;
    
    -- Remover a coluna ID da tabela temporária
    ALTER TABLE temp_import DROP COLUMN id;
    
    -- Construir o comando COPY
    copy_command := 'COPY temp_import FROM ''' || file_path || ''' WITH (FORMAT csv';
    
    IF has_header THEN
        copy_command := copy_command || ', HEADER true';
    END IF;
    
    copy_command := copy_command || ', DELIMITER ''' || delimiter || ''')';
    
    -- Executar o comando COPY
    EXECUTE copy_command;
    
    -- Inserir na tabela real com UUID gerado
    EXECUTE 'INSERT INTO disposable_products (id, ' || 
            (SELECT string_agg(column_name, ', ') 
             FROM information_schema.columns 
             WHERE table_name = 'temp_import') || 
            ') SELECT gen_random_uuid(), * FROM temp_import';
    
    -- Limpar
    DROP TABLE temp_import;
END;
$function$;

CREATE OR REPLACE FUNCTION public.encrypt_environment_variables()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  -- Criptografar token se não estiver já criptografado
  IF NEW.token IS NOT NULL AND LENGTH(NEW.token) < 100 THEN
    NEW.token = encrypt_sensitive_data(NEW.token);
  END IF;
  
  -- Criptografar service_url se não estiver já criptografado
  IF NEW.service_url IS NOT NULL AND LENGTH(NEW.service_url) < 200 THEN
    NEW.service_url = encrypt_sensitive_data(NEW.service_url);
  END IF;
  
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_audit_data(user_id uuid DEFAULT auth.uid())
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
    RETURN jsonb_build_object(
        'created_by', user_id,
        'updated_by', user_id,
        'created_at', now(),
        'updated_at', now(),
        'version', 1,
        'is_active', true
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.log_environment_variables_access()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
BEGIN
  -- Log específico para acessos a environment_variables
  INSERT INTO public.audit_logs (
    table_name,
    record_id,
    action,
    old_values,
    new_values,
    performed_by,
    context,
    ip_address
  ) VALUES (
    'environment_variables_access',
    COALESCE(NEW.id, OLD.id),
    TG_OP,
    CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP != 'DELETE' THEN to_jsonb(NEW) ELSE NULL END,
    auth.uid(),
    jsonb_build_object(
      'source', 'environment_variables_trigger',
      'authorized_function', is_authorized_edge_function(),
      'current_role', current_setting('role', true),
      'headers', current_setting('request.headers', true)
    ),
    (current_setting('request.headers', true)::json ->> 'x-real-ip')::inet
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$function$;

CREATE OR REPLACE FUNCTION public.can_access_simulation(simulation_id uuid, check_user_id uuid DEFAULT NULL::uuid, check_session_id text DEFAULT NULL::text)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  -- Check if simulation exists and user has access
  RETURN EXISTS (
    SELECT 1 
    FROM public.event_simulations es
    WHERE es.id = simulation_id
    AND (
      -- User owns the simulation
      (check_user_id IS NOT NULL AND es.user_id = check_user_id) OR
      -- Anonymous access via session
      (check_session_id IS NOT NULL AND es.user_id IS NULL AND es.session_info ->> 'sessionId' = check_session_id) OR
      -- Admin access
      (check_user_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.profiles WHERE id = check_user_id AND role = 'admin'
      ))
    )
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.validate_special_price_structure(price_data jsonb)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
DECLARE
    range_item jsonb;
    prev_max_guests integer := 0;
BEGIN
    -- Se não há special_pricing, não precisa validar
    IF price_data IS NULL THEN
        RETURN true;
    END IF;
    
    -- Validar se é um array
    IF jsonb_typeof(price_data) != 'array' THEN
        RAISE EXCEPTION 'special_price deve ser um array JSON';
    END IF;
    
    -- Validar cada item do array
    FOR range_item IN SELECT * FROM jsonb_array_elements(price_data)
    LOOP
        -- Verificar campos obrigatórios
        IF NOT (range_item ? 'minGuests' AND range_item ? 'maxGuests' AND range_item ? 'pricePerPerson') THEN
            RAISE EXCEPTION 'Cada faixa deve ter minGuests, maxGuests e pricePerPerson';
        END IF;
        
        -- Validar tipos e valores
        IF (range_item->>'minGuests')::integer <= 0 OR 
           (range_item->>'maxGuests')::integer <= 0 OR 
           (range_item->>'pricePerPerson')::numeric <= 0 THEN
            RAISE EXCEPTION 'Valores devem ser positivos';
        END IF;
        
        -- Validar que minGuests <= maxGuests
        IF (range_item->>'minGuests')::integer > (range_item->>'maxGuests')::integer THEN
            RAISE EXCEPTION 'minGuests deve ser menor ou igual a maxGuests';
        END IF;
    END LOOP;
    
    RETURN true;
END;
$function$;

CREATE OR REPLACE FUNCTION public.calculate_guest_range(price_data jsonb)
RETURNS TABLE(min_guests integer, max_guests integer)
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
BEGIN
    IF price_data IS NULL OR jsonb_array_length(price_data) = 0 THEN
        RETURN QUERY SELECT NULL::integer, NULL::integer;
        RETURN;
    END IF;
    
    RETURN QUERY
    SELECT 
        MIN((item->>'minGuests')::integer) as min_guests,
        MAX((item->>'maxGuests')::integer) as max_guests
    FROM jsonb_array_elements(price_data) AS item;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_pricing_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
DECLARE
    guest_range RECORD;
BEGIN
    -- Validar special_price se special_pricing for true
    IF NEW.special_pricing = true AND NEW.special_price IS NOT NULL THEN
        PERFORM validate_special_price_structure(NEW.special_price);
        
        -- Calcular min/max guests
        SELECT * INTO guest_range FROM calculate_guest_range(NEW.special_price);
        NEW.min_guests_supported := guest_range.min_guests;
        NEW.max_guests_supported := guest_range.max_guests;
        NEW.pricing_type := 'range_based';
    ELSE
        NEW.min_guests_supported := NULL;
        NEW.max_guests_supported := NULL;
        NEW.pricing_type := 'flat_rate';
    END IF;
    
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_conversation_timestamp()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
BEGIN
  UPDATE public.conversations 
  SET 
    last_message_at = NEW.created_at,
    updated_at = now(),
    -- Reset sender's unread count and increment receiver's count
    client_unread_count = CASE 
      WHEN NEW.sender_type = 'supplier' THEN client_unread_count + 1 
      ELSE 0  -- Reset client unread count when client sends message
    END,
    supplier_unread_count = CASE 
      WHEN NEW.sender_type = 'client' THEN supplier_unread_count + 1 
      ELSE 0  -- Reset supplier unread count when supplier sends message
    END
  WHERE id = NEW.conversation_id;
  
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fix_specific_terms(input_text text)
RETURNS text
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
DECLARE
  result text;
BEGIN
  result := input_text;
  
  -- Corrigir caracteres quebrados do CSV
  result := regexp_replace(result, 'Bal[^a-zA-Z0-9]o', 'Balão', 'g');
  result := regexp_replace(result, 'Balao', 'Balão', 'g');
  result := regexp_replace(result, 'Pre[^a-zA-Z0-9]o', 'Preço', 'g');
  result := regexp_replace(result, 'Preco', 'Preço', 'g');
  result := regexp_replace(result, 'Beb[^a-zA-Z0-9]', 'Bebê', 'g');
  result := regexp_replace(result, 'Bebe', 'Bebê', 'g');
  result := regexp_replace(result, 'Lil[^a-zA-Z0-9]s', 'Lilás', 'g');
  result := regexp_replace(result, 'Lilas', 'Lilás', 'g');
  result := regexp_replace(result, 'Di[^a-zA-Z0-9]metro', 'Diâmetro', 'g');
  result := regexp_replace(result, 'Diametro', 'Diâmetro', 'g');
  result := regexp_replace(result, 'diametro', 'diâmetro', 'g');
  result := regexp_replace(result, 'N[^a-zA-Z0-9]mero', 'Número', 'g');
  result := regexp_replace(result, 'Numero', 'Número', 'g');
  result := regexp_replace(result, 'numero', 'número', 'g');
  result := regexp_replace(result, 'Chap[^a-zA-Z0-9]us', 'Chapéus', 'g');
  result := regexp_replace(result, 'Chapeus', 'Chapéus', 'g');
  result := regexp_replace(result, 'Ros[^a-zA-Z0-9]', 'Rosê', 'g');
  result := regexp_replace(result, 'Rose', 'Rosê', 'g');
  result := regexp_replace(result, 'Degrad[^a-zA-Z0-9]', 'Degradê', 'g');
  result := regexp_replace(result, 'Degrade', 'Degradê', 'g');
  result := regexp_replace(result, 'Anivers[^a-zA-Z0-9]rio', 'Aniversário', 'g');
  result := regexp_replace(result, 'Aniversario', 'Aniversário', 'g');
  result := regexp_replace(result, 'Crian[^a-zA-Z0-9]a', 'Criança', 'g');
  result := regexp_replace(result, 'Crianca', 'Criança', 'g');
  result := regexp_replace(result, 'Cora[^a-zA-Z0-9]o', 'Coração', 'g');
  result := regexp_replace(result, 'Coracao', 'Coração', 'g');
  result := regexp_replace(result, 'Dourado[^a-zA-Z0-9]', 'Douradô', 'g');
  result := regexp_replace(result, 'Ber[^a-zA-Z0-9]rio', 'Berçário', 'g');
  result := regexp_replace(result, 'Bercario', 'Berçário', 'g');
  
  -- Corrigir valores específicos encontrados
  result := regexp_replace(result, 'L[^a-zA-Z0-9]tex', 'Látex', 'g');
  result := regexp_replace(result, 'Latex', 'Látex', 'g');
  result := regexp_replace(result, 'Pl[^a-zA-Z0-9]stico', 'Plástico', 'g');
  result := regexp_replace(result, 'Plastico', 'Plástico', 'g');
  
  RETURN result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id, 
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'phone', NEW.phone),
    'client'
  );
  RETURN NEW;
END;
$function$;