-- Add card_encrypted column to profiles_payments table if not exists
ALTER TABLE public.profiles_payments 
ADD COLUMN IF NOT EXISTS card_encrypted TEXT;