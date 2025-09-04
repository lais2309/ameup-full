-- Corrigir a função log_audit_changes para lidar com usuários anônimos
CREATE OR REPLACE FUNCTION public.log_audit_changes()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
    old_data JSONB;
    new_data JSONB;
    changed_fields TEXT[] := '{}';
    field_name TEXT;
    performer_id UUID;
BEGIN
    -- Converter OLD e NEW para JSONB
    IF TG_OP = 'DELETE' THEN
        old_data := to_jsonb(OLD);
        new_data := NULL;
    ELSIF TG_OP = 'INSERT' THEN
        old_data := NULL;
        new_data := to_jsonb(NEW);
    ELSE -- UPDATE
        old_data := to_jsonb(OLD);
        new_data := to_jsonb(NEW);
        
        -- Identificar campos que mudaram
        FOR field_name IN SELECT key FROM jsonb_each(old_data) LOOP
            IF old_data->field_name != new_data->field_name THEN
                changed_fields := array_append(changed_fields, field_name);
            END IF;
        END LOOP;
    END IF;

    -- Determinar o performer_id, priorizando campos de auditoria ou auth.uid()
    performer_id := COALESCE(
        NEW.updated_by, 
        NEW.created_by, 
        OLD.updated_by, 
        auth.uid()
    );
    
    -- Só inserir log se temos um performer_id válido (usuário autenticado)
    -- Para operações de usuários anônimos, não criar log automático
    IF performer_id IS NOT NULL THEN
        INSERT INTO public.audit_logs (
            table_name,
            record_id,
            action,
            old_values,
            new_values,
            changed_fields,
            performed_by,
            context
        ) VALUES (
            TG_TABLE_NAME,
            COALESCE(NEW.id, OLD.id),
            TG_OP,
            old_data,
            new_data,
            changed_fields,
            performer_id,
            jsonb_build_object('trigger', 'auto', 'table_schema', TG_TABLE_SCHEMA)
        );
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$function$;