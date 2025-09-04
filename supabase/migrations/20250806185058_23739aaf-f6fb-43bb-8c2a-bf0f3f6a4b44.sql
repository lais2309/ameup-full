-- Add approval columns to suppliers table
ALTER TABLE public.suppliers 
ADD COLUMN is_approved boolean NOT NULL DEFAULT false,
ADD COLUMN rejection_reason text;

-- Create index for faster queries on approval status
CREATE INDEX idx_suppliers_approval_status ON public.suppliers(is_approved);

-- Update existing suppliers to be approved by default (grandfathering)
UPDATE public.suppliers SET is_approved = true WHERE created_at < now();