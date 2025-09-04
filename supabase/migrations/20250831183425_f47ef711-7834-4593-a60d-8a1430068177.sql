-- Criar função ameup_tax para calcular taxa total da AmeUp
CREATE OR REPLACE FUNCTION public.ameup_tax(
  installment_id integer,
  card_brand text,
  supplier_ids uuid[]
)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  platform_tax numeric := 0;
  installment_tax numeric := 0;
  commission_tax numeric := 0;
  total_tax numeric := 0;
  column_name text;
BEGIN
  -- 1. Buscar taxa da plataforma (ID = 13)
  SELECT COALESCE(tax_platform, 0) INTO platform_tax
  FROM tax_checkout 
  WHERE id = 13;
  
  -- 2. Buscar taxa de parcelamento baseada na bandeira do cartão
  -- Mapear bandeira para coluna correspondente
  CASE LOWER(card_brand)
    WHEN 'visa' THEN column_name := 'visa';
    WHEN 'mastercard' THEN column_name := 'master';
    WHEN 'elo' THEN column_name := 'elo';
    WHEN 'hipercard' THEN column_name := 'hiper';
    ELSE column_name := 'others';
  END CASE;
  
  -- Buscar a taxa de parcelamento para a bandeira e parcela específica
  EXECUTE format('SELECT COALESCE(%I, 0) FROM tax_checkout WHERE id = $1', column_name) 
  INTO installment_tax 
  USING installment_id;
  
  -- 3. Somar as taxas de comissão de todos os fornecedores
  SELECT COALESCE(SUM(tax_comission), 0) INTO commission_tax
  FROM suppliers 
  WHERE id = ANY(supplier_ids) 
    AND is_active = true 
    AND is_approved = true;
  
  -- 4. Calcular taxa total
  total_tax := platform_tax + installment_tax + commission_tax;
  
  -- Log da operação para auditoria
  INSERT INTO audit_logs (
    table_name,
    record_id,
    action,
    context,
    performed_by
  ) VALUES (
    'ameup_tax_calculation',
    gen_random_uuid(),
    'CALCULATE_TAX',
    jsonb_build_object(
      'installment_id', installment_id,
      'card_brand', card_brand,
      'supplier_count', array_length(supplier_ids, 1),
      'platform_tax', platform_tax,
      'installment_tax', installment_tax,
      'commission_tax', commission_tax,
      'total_tax', total_tax
    ),
    auth.uid()
  );
  
  RETURN total_tax;
END;
$function$;