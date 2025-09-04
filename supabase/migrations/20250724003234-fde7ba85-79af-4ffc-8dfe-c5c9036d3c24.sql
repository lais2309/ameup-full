-- Adicionar coluna image_url na tabela decoration_products
ALTER TABLE decoration_products 
ADD COLUMN image_url text DEFAULT 'https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?w=400&h=400&fit=crop';

-- Atualizar alguns registros com imagens representativas usando placeholder images
UPDATE decoration_products 
SET image_url = CASE 
  WHEN product ILIKE '%balão%' OR product ILIKE '%balao%' THEN 'https://images.unsplash.com/photo-1581090464777-f3220bbe1b8b?w=400&h=400&fit=crop'
  WHEN product ILIKE '%flor%' OR product ILIKE '%flores%' THEN 'https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?w=400&h=400&fit=crop'
  WHEN product ILIKE '%luz%' OR product ILIKE '%light%' THEN 'https://images.unsplash.com/photo-1500673922987-e212871fec22?w=400&h=400&fit=crop'
  WHEN material ILIKE '%madeira%' OR material ILIKE '%wood%' THEN 'https://images.unsplash.com/photo-1472396961693-142e6e269027?w=400&h=400&fit=crop'
  WHEN product ILIKE '%tecido%' OR material ILIKE '%tecido%' THEN 'https://images.unsplash.com/photo-1486718448742-163732cd1544?w=400&h=400&fit=crop'
  ELSE 'https://images.unsplash.com/photo-1618160702438-9b02ab6515c9?w=400&h=400&fit=crop'
END
WHERE image_url IS NULL;