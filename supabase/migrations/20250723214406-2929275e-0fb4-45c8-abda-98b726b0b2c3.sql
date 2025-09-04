-- Aplicar correções de caracteres especiais nos valores da tabela decoration_products
UPDATE decoration_products SET product = fix_specific_terms(product) WHERE product IS NOT NULL;
UPDATE decoration_products SET sub_product = fix_specific_terms(sub_product) WHERE sub_product IS NOT NULL;
UPDATE decoration_products SET color = fix_specific_terms(color) WHERE color IS NOT NULL;
UPDATE decoration_products SET size = fix_specific_terms(size) WHERE size IS NOT NULL;
UPDATE decoration_products SET price = fix_specific_terms(price) WHERE price IS NOT NULL;
UPDATE decoration_products SET material = fix_specific_terms(material) WHERE material IS NOT NULL;
UPDATE decoration_products SET seller = fix_specific_terms(seller) WHERE seller IS NOT NULL;