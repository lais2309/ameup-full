-- Etapa 1: Adicionar coluna supplier_id em todas as tabelas de produtos

-- Adicionar supplier_id nas tabelas cake_*
ALTER TABLE public.cake_sizes 
ADD COLUMN supplier_id UUID REFERENCES public.suppliers(id);

ALTER TABLE public.cake_flavors 
ADD COLUMN supplier_id UUID REFERENCES public.suppliers(id);

ALTER TABLE public.cake_fillings 
ADD COLUMN supplier_id UUID REFERENCES public.suppliers(id);

ALTER TABLE public.cake_decorations 
ADD COLUMN supplier_id UUID REFERENCES public.suppliers(id);

-- Adicionar supplier_id nas outras tabelas de produtos
ALTER TABLE public.candy_products 
ADD COLUMN supplier_id UUID REFERENCES public.suppliers(id);

ALTER TABLE public.decoration_products 
ADD COLUMN supplier_id UUID REFERENCES public.suppliers(id);

ALTER TABLE public.disposable_products 
ADD COLUMN supplier_id UUID REFERENCES public.suppliers(id);

-- Criar índices para melhor performance
CREATE INDEX idx_cake_sizes_supplier_id ON public.cake_sizes(supplier_id);
CREATE INDEX idx_cake_flavors_supplier_id ON public.cake_flavors(supplier_id);
CREATE INDEX idx_cake_fillings_supplier_id ON public.cake_fillings(supplier_id);
CREATE INDEX idx_cake_decorations_supplier_id ON public.cake_decorations(supplier_id);
CREATE INDEX idx_candy_products_supplier_id ON public.candy_products(supplier_id);
CREATE INDEX idx_decoration_products_supplier_id ON public.decoration_products(supplier_id);
CREATE INDEX idx_disposable_products_supplier_id ON public.disposable_products(supplier_id);

-- Etapa 2: Criar suppliers para sellers únicos existentes (exceto AmeUp que já existe)

-- Inserir suppliers baseados nos sellers únicos de todas as tabelas
WITH unique_sellers AS (
  SELECT DISTINCT seller as name FROM (
    SELECT seller FROM public.cake_sizes WHERE seller IS NOT NULL AND seller != 'AmeUp'
    UNION 
    SELECT seller FROM public.cake_flavors WHERE seller IS NOT NULL AND seller != 'AmeUp'
    UNION 
    SELECT seller FROM public.cake_fillings WHERE seller IS NOT NULL AND seller != 'AmeUp'
    UNION 
    SELECT seller FROM public.cake_decorations WHERE seller IS NOT NULL AND seller != 'AmeUp'
    UNION 
    SELECT seller FROM public.candy_products WHERE seller IS NOT NULL AND seller != 'AmeUp'
    UNION 
    SELECT seller FROM public.decoration_products WHERE seller IS NOT NULL AND seller != 'AmeUp'
    UNION 
    SELECT seller FROM public.disposable_products WHERE seller IS NOT NULL AND seller != 'AmeUp'
  ) sellers
  WHERE name IS NOT NULL
)
INSERT INTO public.suppliers (name, service_type, contact_email, description, created_by, updated_by, created_at, updated_at, version, is_active)
SELECT 
  name,
  'doces' as service_type, -- Categoria padrão, pode ser ajustada depois
  LOWER(REPLACE(REPLACE(name, ' ', ''), '-', '')) || '@temp-supplier.com' as contact_email,
  'Fornecedor criado automaticamente durante migração de dados' as description,
  '00000000-0000-0000-0000-000000000000'::uuid as created_by, -- UUID temporário para migration
  '00000000-0000-0000-0000-000000000000'::uuid as updated_by,
  now() as created_at,
  now() as updated_at,
  1 as version,
  true as is_active
FROM unique_sellers
WHERE name NOT IN (SELECT name FROM public.suppliers);

-- Etapa 3: Linkar produtos aos suppliers baseado no nome do seller

-- Primeiro, criar ou obter o supplier AmeUp se não existir
INSERT INTO public.suppliers (name, service_type, contact_email, description, created_by, updated_by, created_at, updated_at, version, is_active)
SELECT 
  'AmeUp',
  'doces',
  'contato@ameup.com',
  'Fornecedor principal AmeUp',
  '00000000-0000-0000-0000-000000000000'::uuid,
  '00000000-0000-0000-0000-000000000000'::uuid,
  now(),
  now(),
  1,
  true
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers WHERE name = 'AmeUp');

-- Atualizar cake_sizes
UPDATE public.cake_sizes 
SET supplier_id = s.id 
FROM public.suppliers s 
WHERE cake_sizes.seller = s.name;

-- Atualizar cake_flavors
UPDATE public.cake_flavors 
SET supplier_id = s.id 
FROM public.suppliers s 
WHERE cake_flavors.seller = s.name;

-- Atualizar cake_fillings
UPDATE public.cake_fillings 
SET supplier_id = s.id 
FROM public.suppliers s 
WHERE cake_fillings.seller = s.name;

-- Atualizar cake_decorations
UPDATE public.cake_decorations 
SET supplier_id = s.id 
FROM public.suppliers s 
WHERE cake_decorations.seller = s.name;

-- Atualizar candy_products
UPDATE public.candy_products 
SET supplier_id = s.id 
FROM public.suppliers s 
WHERE candy_products.seller = s.name;

-- Atualizar decoration_products
UPDATE public.decoration_products 
SET supplier_id = s.id 
FROM public.suppliers s 
WHERE decoration_products.seller = s.name;

-- Atualizar disposable_products
UPDATE public.disposable_products 
SET supplier_id = s.id 
FROM public.suppliers s 
WHERE disposable_products.seller = s.name;