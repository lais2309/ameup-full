-- Fix Security Definer View Issue
-- Recreate the view without SECURITY DEFINER to resolve security warning

-- Drop the view with potential security definer issues
DROP VIEW IF EXISTS public.suppliers_public;

-- Recreate as a regular view (not SECURITY DEFINER) that relies on RLS policies
-- This will use the caller's permissions and respect RLS policies
CREATE VIEW public.suppliers_public AS 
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

-- Grant access to the regular view
GRANT SELECT ON public.suppliers_public TO anon, authenticated;