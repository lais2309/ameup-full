-- Expandir a função fix_specific_terms para corrigir valores específicos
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
  
  -- Corrigir valores específicos encontrados
  result := regexp_replace(result, 'L[^a-zA-Z0-9]tex', 'Látex', 'g');
  result := regexp_replace(result, 'Latex', 'Látex', 'g');
  result := regexp_replace(result, 'Pl[^a-zA-Z0-9]stico', 'Plástico', 'g');
  result := regexp_replace(result, 'Plastico', 'Plástico', 'g');
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Aplicar correções específicas em todas as colunas da tabela decoration_products
UPDATE decoration_products SET product = fix_specific_terms(product) WHERE product IS NOT NULL;
UPDATE decoration_products SET sub_product = fix_specific_terms(sub_product) WHERE sub_product IS NOT NULL;
UPDATE decoration_products SET color = fix_specific_terms(color) WHERE color IS NOT NULL;
UPDATE decoration_products SET size = fix_specific_terms(size) WHERE size IS NOT NULL;
UPDATE decoration_products SET price = fix_specific_terms(price) WHERE price IS NOT NULL;
UPDATE decoration_products SET material = fix_specific_terms(material) WHERE material IS NOT NULL;
UPDATE decoration_products SET seller = fix_specific_terms(seller) WHERE seller IS NOT NULL;