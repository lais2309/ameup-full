-- Ativar produtos inativos de salgados/buffet
UPDATE suppliers_product 
SET is_active = true, 
    updated_at = now(),
    updated_by = (SELECT id FROM profiles WHERE role = 'admin' LIMIT 1)
WHERE category = 'buffet' AND is_active = false;

-- Criar produtos básicos de doces na tabela suppliers_product conectados aos fornecedores existentes
INSERT INTO suppliers_product (
    name, 
    description, 
    category, 
    price, 
    additional_item, 
    supplier_id,
    created_by,
    updated_by
)
SELECT 
    DISTINCT cp.product as name,
    COALESCE('Doces artesanais de ' || cp.product, 'Produto de doces') as description,
    'doces' as category,
    COALESCE(cp.price, 50.00) as price,
    'Doces especiais por pessoa' as additional_item,
    s.id as supplier_id,
    (SELECT id FROM profiles WHERE role = 'admin' LIMIT 1) as created_by,
    (SELECT id FROM profiles WHERE role = 'admin' LIMIT 1) as updated_by
FROM candy_products cp
CROSS JOIN suppliers s
WHERE s.service_type LIKE '%doces%' 
    AND cp.product IS NOT NULL
    AND NOT EXISTS (
        SELECT 1 FROM suppliers_product sp 
        WHERE sp.category = 'doces' AND sp.supplier_id = s.id
    )
LIMIT 10;

-- Criar produtos básicos de decoração na tabela suppliers_product conectados aos fornecedores existentes
INSERT INTO suppliers_product (
    name, 
    description, 
    category, 
    price, 
    additional_item, 
    supplier_id,
    created_by,
    updated_by
)
SELECT 
    DISTINCT dp.product as name,
    COALESCE('Decoração de ' || dp.product, 'Produto de decoração') as description,
    'decoracao' as category,
    COALESCE(dp.price, 100.00) as price,
    'Itens de decoração temática' as additional_item,
    s.id as supplier_id,
    (SELECT id FROM profiles WHERE role = 'admin' LIMIT 1) as created_by,
    (SELECT id FROM profiles WHERE role = 'admin' LIMIT 1) as updated_by
FROM decoration_products dp
CROSS JOIN suppliers s
WHERE s.service_type LIKE '%decoracao%' 
    AND dp.product IS NOT NULL
    AND NOT EXISTS (
        SELECT 1 FROM suppliers_product sp 
        WHERE sp.category = 'decoracao' AND sp.supplier_id = s.id
    )
LIMIT 15;