-- Atualizar valores existentes removendo "R$ " e convertendo vírgulas para pontos
UPDATE decoration_products 
SET price = CASE 
  WHEN price IS NULL OR price = '' THEN NULL
  WHEN price ~ '^R\$\s*[0-9]+,[0-9]+$' THEN 
    REPLACE(REPLACE(price, 'R$ ', ''), ',', '.')
  WHEN price ~ '^R\$\s*[0-9]+$' THEN 
    REPLACE(price, 'R$ ', '')
  WHEN price ~ '^[0-9]+,[0-9]+$' THEN 
    REPLACE(price, ',', '.')
  ELSE price
END
WHERE price IS NOT NULL;

-- Alterar o tipo da coluna price de text para numeric
ALTER TABLE decoration_products 
ALTER COLUMN price TYPE numeric USING price::numeric;