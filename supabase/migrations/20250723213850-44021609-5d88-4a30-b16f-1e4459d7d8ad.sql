-- Expandir a função fix_specific_terms para corrigir mais caracteres especiais
CREATE OR REPLACE FUNCTION fix_specific_terms(input_text text) RETURNS text AS $$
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
  
  -- Corrigir caracteres especiais gerais
  result := regexp_replace(result, '[^a-zA-Z0-9]o([^a-zA-Z0-9]|$)', 'ão\1', 'g');
  result := regexp_replace(result, '[^a-zA-Z0-9]a([^a-zA-Z0-9]|$)', 'ã\1', 'g');
  result := regexp_replace(result, '[^a-zA-Z0-9]e([^a-zA-Z0-9]|$)', 'ê\1', 'g');
  result := regexp_replace(result, '[^a-zA-Z0-9]u([^a-zA-Z0-9]|$)', 'ú\1', 'g');
  result := regexp_replace(result, '[^a-zA-Z0-9]s([^a-zA-Z0-9]|$)', 'ás\1', 'g');
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Aplicar correções em todas as colunas de texto da tabela decoration_products
UPDATE decoration_products SET "Produto" = fix_specific_terms("Produto") WHERE "Produto" IS NOT NULL;
UPDATE decoration_products SET "Subproduto" = fix_specific_terms("Subproduto") WHERE "Subproduto" IS NOT NULL;
UPDATE decoration_products SET "Cor / Tema" = fix_specific_terms("Cor / Tema") WHERE "Cor / Tema" IS NOT NULL;
UPDATE decoration_products SET "Tamanho" = fix_specific_terms("Tamanho") WHERE "Tamanho" IS NOT NULL;
UPDATE decoration_products SET "Preço Site" = fix_specific_terms("Preço Site") WHERE "Preço Site" IS NOT NULL;
UPDATE decoration_products SET "Material" = fix_specific_terms("Material") WHERE "Material" IS NOT NULL;
UPDATE decoration_products SET "Vendedor" = fix_specific_terms("Vendedor") WHERE "Vendedor" IS NOT NULL;