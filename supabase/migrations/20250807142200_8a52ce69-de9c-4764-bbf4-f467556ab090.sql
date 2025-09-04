
-- Adicionar campo image_url na tabela candy_products
ALTER TABLE public.candy_products 
ADD COLUMN image_url TEXT;

-- Criar bucket para imagens dos doces gourmet
INSERT INTO storage.buckets (id, name, public)
VALUES ('candy-products', 'candy-products', true);

-- Criar política RLS para permitir que administradores façam upload de imagens
CREATE POLICY "Admins can upload candy product images" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'candy-products' AND 
  is_admin()
);

-- Criar política RLS para permitir que administradores atualizem imagens
CREATE POLICY "Admins can update candy product images" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'candy-products' AND 
  is_admin()
);

-- Criar política RLS para permitir que administradores removam imagens
CREATE POLICY "Admins can delete candy product images" ON storage.objects
FOR DELETE USING (
  bucket_id = 'candy-products' AND 
  is_admin()
);

-- Permitir que todos vejam as imagens publicamente
CREATE POLICY "Anyone can view candy product images" ON storage.objects
FOR SELECT USING (bucket_id = 'candy-products');
