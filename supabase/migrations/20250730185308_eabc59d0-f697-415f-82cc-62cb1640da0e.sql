-- Add user_id to suppliers table
ALTER TABLE public.suppliers 
ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add role to profiles table
ALTER TABLE public.profiles 
ADD COLUMN role TEXT DEFAULT 'client' CHECK (role IN ('client', 'supplier'));

-- Create RLS policies for suppliers
CREATE POLICY "Suppliers can manage their own data" 
ON public.suppliers 
FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Create RLS policy for supplier registration
CREATE POLICY "Users can create supplier profile" 
ON public.suppliers 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Update existing suppliers products RLS policy to work with user_id
DROP POLICY IF EXISTS "Suppliers can manage their own products" ON public.suppliers_product;

CREATE POLICY "Suppliers can manage their own products" 
ON public.suppliers_product 
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.suppliers 
    WHERE suppliers.id = suppliers_product.supplier_id 
    AND suppliers.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.suppliers 
    WHERE suppliers.id = suppliers_product.supplier_id 
    AND suppliers.user_id = auth.uid()
  )
);

-- Allow authenticated users to view suppliers
CREATE POLICY "Authenticated users can view suppliers" 
ON public.suppliers 
FOR SELECT 
TO authenticated
USING (true);

-- Create trigger to automatically create profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id, 
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.email,
    'client'
  );
  RETURN NEW;
END;
$$;

-- Create trigger for new users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();