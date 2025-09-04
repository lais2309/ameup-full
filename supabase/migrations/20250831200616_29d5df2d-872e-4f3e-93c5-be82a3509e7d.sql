-- Create function to get supplier account
CREATE OR REPLACE FUNCTION public.get_supplier_account(supplier_uuid uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RETURN (
    SELECT account
    FROM suppliers
    WHERE id = supplier_uuid
    LIMIT 1
  );
END;
$function$;