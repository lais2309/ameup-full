
-- Adicionar coluna special_pricing para identificar se usa precificação especial
ALTER TABLE suppliers_product 
ADD COLUMN special_pricing BOOLEAN NOT NULL DEFAULT false;

-- Adicionar coluna special_price para guardar precificação por intervalos
ALTER TABLE suppliers_product 
ADD COLUMN special_price JSONB;

-- Permitir valores NULL na coluna price existente
ALTER TABLE suppliers_product 
ALTER COLUMN price DROP NOT NULL;

-- Criar índice para melhorar performance nas consultas JSONB
CREATE INDEX idx_suppliers_product_special_price 
ON suppliers_product USING GIN (special_price);

-- Criar índice para consultas por special_pricing
CREATE INDEX idx_suppliers_product_special_pricing 
ON suppliers_product (special_pricing);

-- Adicionar comentários para documentar a estrutura
COMMENT ON COLUMN suppliers_product.special_pricing IS 
'Indica se o produto usa precificação especial por faixas de convidados';

COMMENT ON COLUMN suppliers_product.special_price IS 
'Array JSON com faixas de preço: [{"minGuests": number, "maxGuests": number, "pricePerPerson": decimal}]';

COMMENT ON COLUMN suppliers_product.price IS 
'Preço por pessoa (usado quando special_pricing = false)';
