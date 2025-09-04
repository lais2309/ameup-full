-- Add missing columns to suppliers table for the registration form
ALTER TABLE public.suppliers 
ADD COLUMN IF NOT EXISTS document_number text,
ADD COLUMN IF NOT EXISTS legal_representative text,
ADD COLUMN IF NOT EXISTS city text,
ADD COLUMN IF NOT EXISTS state text,
ADD COLUMN IF NOT EXISTS instagram text;