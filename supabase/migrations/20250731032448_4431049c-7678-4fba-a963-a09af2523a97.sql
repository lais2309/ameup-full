
-- Adicionar coluna seller nas tabelas cake_* com valor padrão "AmeUp"

-- Adicionar seller na tabela cake_sizes
ALTER TABLE public.cake_sizes 
ADD COLUMN seller TEXT DEFAULT 'AmeUp';

-- Adicionar seller na tabela cake_flavors
ALTER TABLE public.cake_flavors 
ADD COLUMN seller TEXT DEFAULT 'AmeUp';

-- Adicionar seller na tabela cake_fillings
ALTER TABLE public.cake_fillings 
ADD COLUMN seller TEXT DEFAULT 'AmeUp';

-- Adicionar seller na tabela cake_decorations
ALTER TABLE public.cake_decorations 
ADD COLUMN seller TEXT DEFAULT 'AmeUp';

-- Atualizar registros existentes na tabela candy_products que não têm seller definido
UPDATE public.candy_products 
SET seller = 'AmeUp' 
WHERE seller IS NULL;

-- Definir valor padrão para novos registros em candy_products
ALTER TABLE public.candy_products 
ALTER COLUMN seller SET DEFAULT 'AmeUp';
