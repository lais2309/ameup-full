-- Create RLS policy to allow public read access to tax_checkout table
-- This table contains tax rate information needed for checkout calculations

CREATE POLICY "Allow public read access to tax checkout data" 
ON public.tax_checkout 
FOR SELECT 
USING (true);