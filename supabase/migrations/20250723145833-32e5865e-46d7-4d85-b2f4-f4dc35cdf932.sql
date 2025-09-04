-- Create policy to allow public access to disposable products
CREATE POLICY "Anyone can view disposable products" 
ON public.disposable_products 
FOR SELECT 
USING (true);