-- Enable RLS on candy_products table
ALTER TABLE public.candy_products ENABLE ROW LEVEL SECURITY;

-- Create policy to allow public read access to candy products
CREATE POLICY "Anyone can view candy products" 
ON public.candy_products 
FOR SELECT 
USING (true);