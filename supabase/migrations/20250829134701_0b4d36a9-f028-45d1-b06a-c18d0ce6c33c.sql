-- Corrigir a última função com search_path mutable
CREATE OR REPLACE FUNCTION public.update_profiles_payments_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$;