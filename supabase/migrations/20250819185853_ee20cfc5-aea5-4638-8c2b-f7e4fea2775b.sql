-- Atualizar supplier_id nas tabelas cake* e candy_products para o supplier "Ameup Doces"
-- De: 55149252-099b-42ea-a5a5-b3a60750ddc2 
-- Para: 240e9bcd-5e90-42e8-b925-1fb5c3d0244c

-- Atualizar cake_decorations
UPDATE cake_decorations 
SET supplier_id = '240e9bcd-5e90-42e8-b925-1fb5c3d0244c'
WHERE supplier_id = '55149252-099b-42ea-a5a5-b3a60750ddc2';

-- Atualizar cake_fillings
UPDATE cake_fillings 
SET supplier_id = '240e9bcd-5e90-42e8-b925-1fb5c3d0244c'
WHERE supplier_id = '55149252-099b-42ea-a5a5-b3a60750ddc2';

-- Atualizar cake_flavors
UPDATE cake_flavors 
SET supplier_id = '240e9bcd-5e90-42e8-b925-1fb5c3d0244c'
WHERE supplier_id = '55149252-099b-42ea-a5a5-b3a60750ddc2';

-- Atualizar cake_sizes
UPDATE cake_sizes 
SET supplier_id = '240e9bcd-5e90-42e8-b925-1fb5c3d0244c'
WHERE supplier_id = '55149252-099b-42ea-a5a5-b3a60750ddc2';

-- Atualizar candy_products
UPDATE candy_products 
SET supplier_id = '240e9bcd-5e90-42e8-b925-1fb5c3d0244c'
WHERE supplier_id = '55149252-099b-42ea-a5a5-b3a60750ddc2';