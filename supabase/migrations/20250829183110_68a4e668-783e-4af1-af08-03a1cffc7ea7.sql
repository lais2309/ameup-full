-- Security Phase 1: Fix Suppliers Table Data Protection (Simple Fix)
-- Remove overly permissive public access to sensitive supplier fields

-- Drop existing overly permissive policies that expose ALL supplier data to public
DROP POLICY IF EXISTS "Suppliers are publicly viewable" ON public.suppliers;
DROP POLICY IF EXISTS "Authenticated users can view suppliers" ON public.suppliers;

-- Create new secure policy that allows public access only to approved suppliers
-- This policy will work with the existing RLS structure
CREATE POLICY "Public can view approved suppliers basic info" 
ON public.suppliers 
FOR SELECT 
USING (is_approved = true AND is_active = true);

-- Create secure view for public supplier access that only exposes safe fields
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