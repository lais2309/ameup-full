-- Atualizar decoration_products para usar o ID existente da AmeUp
UPDATE decoration_products 
SET supplier_id = '55149252-099b-42ea-a5a5-b3a60750ddc2'
WHERE supplier_id != '55149252-099b-42ea-a5a5-b3a60750ddc2' OR supplier_id IS NULL;

-- Atualizar disposable_products para usar o ID existente da AmeUp  
UPDATE disposable_products 
SET supplier_id = '55149252-099b-42ea-a5a5-b3a60750ddc2'
WHERE supplier_id != '55149252-099b-42ea-a5a5-b3a60750ddc2' OR supplier_id IS NULL;