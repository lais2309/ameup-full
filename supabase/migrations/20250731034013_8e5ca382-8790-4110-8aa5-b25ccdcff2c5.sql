-- Criar função security definer para verificar se usuário é admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Remover políticas existentes que serão substituídas
DROP POLICY IF EXISTS "Admins can view all audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Users can insert their own audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Admins can delete any supplier" ON public.suppliers;
DROP POLICY IF EXISTS "Admins can update any supplier" ON public.suppliers;
DROP POLICY IF EXISTS "Admins can manage disposable products" ON public.disposable_products;
DROP POLICY IF EXISTS "Admins can delete any supplier product" ON public.suppliers_product;
DROP POLICY IF EXISTS "Suppliers and admins can manage products" ON public.suppliers_product;

-- Políticas para audit_logs
CREATE POLICY "Admins can view all audit logs" ON public.audit_logs
FOR SELECT USING (public.is_admin());

CREATE POLICY "Users can insert their own audit logs" ON public.audit_logs
FOR INSERT WITH CHECK (performed_by = auth.uid() OR public.is_admin());

CREATE POLICY "Admins can manage all audit logs" ON public.audit_logs
FOR ALL USING (public.is_admin());

-- Políticas para suppliers
CREATE POLICY "Admins can manage all suppliers" ON public.suppliers
FOR ALL USING (public.is_admin());

-- Políticas para disposable_products
CREATE POLICY "Admins can manage all disposable products" ON public.disposable_products
FOR ALL USING (public.is_admin());

-- Políticas para suppliers_product
CREATE POLICY "Admins can manage all supplier products" ON public.suppliers_product
FOR ALL USING (public.is_admin());

CREATE POLICY "Suppliers and admins can manage their products" ON public.suppliers_product
FOR ALL USING (
  (EXISTS (
    SELECT 1 FROM suppliers 
    WHERE suppliers.id = suppliers_product.supplier_id 
    AND suppliers.user_id = auth.uid()
  )) OR public.is_admin()
) WITH CHECK (
  (EXISTS (
    SELECT 1 FROM suppliers 
    WHERE suppliers.id = suppliers_product.supplier_id 
    AND suppliers.user_id = auth.uid()
  )) OR public.is_admin()
);

-- Políticas para cake_decorations
CREATE POLICY "Admins can manage all cake decorations" ON public.cake_decorations
FOR ALL USING (public.is_admin());

-- Políticas para cake_fillings
CREATE POLICY "Admins can manage all cake fillings" ON public.cake_fillings
FOR ALL USING (public.is_admin());

-- Políticas para cake_flavors
CREATE POLICY "Admins can manage all cake flavors" ON public.cake_flavors
FOR ALL USING (public.is_admin());

-- Políticas para cake_sizes
CREATE POLICY "Admins can manage all cake sizes" ON public.cake_sizes
FOR ALL USING (public.is_admin());

-- Políticas para candy_products
CREATE POLICY "Admins can manage all candy products" ON public.candy_products
FOR ALL USING (public.is_admin());

-- Políticas para decoration_products
CREATE POLICY "Admins can manage all decoration products" ON public.decoration_products
FOR ALL USING (public.is_admin());

-- Políticas para profiles
CREATE POLICY "Admins can view all profiles" ON public.profiles
FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can manage all profiles" ON public.profiles
FOR ALL USING (public.is_admin());

-- Políticas para events
CREATE POLICY "Admins can view all events" ON public.events
FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can manage all events" ON public.events
FOR ALL USING (public.is_admin());

-- Políticas para event_simulations
CREATE POLICY "Admins can view all event simulations" ON public.event_simulations
FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can manage all event simulations" ON public.event_simulations
FOR ALL USING (public.is_admin());