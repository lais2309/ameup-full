-- Fase 1: Padronização da Estrutura de Preços por Faixas

-- Criar ENUM para tipos de precificação
CREATE TYPE pricing_type AS ENUM ('flat_rate', 'range_based', 'custom');

-- Adicionar campos auxiliares na tabela suppliers_product
ALTER TABLE public.suppliers_product 
ADD COLUMN pricing_type pricing_type DEFAULT 'flat_rate',
ADD COLUMN min_guests_supported INTEGER,
ADD COLUMN max_guests_supported INTEGER;

-- Função para validar estrutura JSON do special_price
CREATE OR REPLACE FUNCTION validate_special_price_structure(price_data jsonb)
RETURNS boolean AS $$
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
$$ LANGUAGE plpgsql;

-- Função para calcular min/max guests automaticamente
CREATE OR REPLACE FUNCTION calculate_guest_range(price_data jsonb)
RETURNS TABLE(min_guests integer, max_guests integer) AS $$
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
$$ LANGUAGE plpgsql;

-- Função para atualizar campos auxiliares
CREATE OR REPLACE FUNCTION update_pricing_fields()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql;

-- Trigger para validação e atualização automática
CREATE TRIGGER validate_and_update_pricing_fields
    BEFORE INSERT OR UPDATE ON public.suppliers_product
    FOR EACH ROW
    EXECUTE FUNCTION update_pricing_fields();

-- Índices para otimização de performance
CREATE INDEX IF NOT EXISTS idx_suppliers_product_pricing_type 
ON public.suppliers_product(pricing_type);

CREATE INDEX IF NOT EXISTS idx_suppliers_product_guest_range 
ON public.suppliers_product(min_guests_supported, max_guests_supported) 
WHERE special_pricing = true;

CREATE INDEX IF NOT EXISTS idx_suppliers_product_special_price_gin 
ON public.suppliers_product USING GIN(special_price) 
WHERE special_pricing = true;

CREATE INDEX IF NOT EXISTS idx_suppliers_product_category_pricing 
ON public.suppliers_product(category, special_pricing, min_guests_supported);

-- Atualizar registros existentes para definir pricing_type correto
UPDATE public.suppliers_product 
SET pricing_type = CASE 
    WHEN special_pricing = true THEN 'range_based'::pricing_type
    ELSE 'flat_rate'::pricing_type
END;

-- Atualizar min/max guests para registros existentes com special_pricing
UPDATE public.suppliers_product 
SET 
    min_guests_supported = guest_calc.min_guests,
    max_guests_supported = guest_calc.max_guests
FROM (
    SELECT 
        id,
        (SELECT min_guests FROM calculate_guest_range(special_price)) as min_guests,
        (SELECT max_guests FROM calculate_guest_range(special_price)) as max_guests
    FROM public.suppliers_product 
    WHERE special_pricing = true AND special_price IS NOT NULL
) as guest_calc
WHERE suppliers_product.id = guest_calc.id;