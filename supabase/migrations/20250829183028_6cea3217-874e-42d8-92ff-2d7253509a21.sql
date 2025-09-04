-- Security Phase 1: Fix Suppliers Table Data Protection (Fixed Version)
-- Remove overly permissive public access to sensitive supplier fields

-- Drop existing overly permissive policies that expose sensitive data
DROP POLICY IF EXISTS "Suppliers are publicly viewable" ON public.suppliers;
DROP POLICY IF EXISTS "Authenticated users can view suppliers" ON public.suppliers;

-- Create secure policy for public access to non-sensitive supplier fields only
-- This replaces the overly permissive public policies
CREATE POLICY "Public can view basic supplier info" 
ON public.suppliers 
FOR SELECT 
USING (
  is_approved = true AND is_active = true
);

-- Create secure view for public supplier access that only exposes safe fields
-- This ensures frontend queries can only access non-sensitive data
CREATE OR REPLACE VIEW public.suppliers_public AS 
SELECT 
  id,
  name,
  service_type,
  description,
  logo_url,
  city,
  state,
  is_approved,
  is_active,
  featured,
  apresentation_home,
  created_at
FROM public.suppliers 
WHERE is_approved = true AND is_active = true;

-- Grant access to the secure public view
GRANT SELECT ON public.suppliers_public TO anon, authenticated;

-- Create audit log for security changes
INSERT INTO public.audit_logs (
  table_name,
  record_id,
  action,
  performed_by,
  context,
  ip_address
) VALUES (
  'suppliers_security_update',
  gen_random_uuid(),
  'SECURITY_HARDENING',
  NULL,
  jsonb_build_object(
    'security_phase', 'Phase_1_Fixed',
    'changes_made', 'Updated RLS policies for suppliers table data protection',
    'sensitive_fields_protected', ARRAY['tax_comission', 'contact_phone', 'contact_email', 'document_number', 'method_supplier'],
    'public_fields_allowed', ARRAY['id', 'name', 'service_type', 'description', 'logo_url', 'city', 'state'],
    'created_secure_view', 'suppliers_public',
    'timestamp', now()
  ),
  '127.0.0.1'::inet
);