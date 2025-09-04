-- Fix audit_logs constraint to allow SECURE_ACCESS action
ALTER TABLE public.audit_logs DROP CONSTRAINT IF EXISTS audit_logs_action_check;

-- Add new constraint that includes SECURE_ACCESS
ALTER TABLE public.audit_logs ADD CONSTRAINT audit_logs_action_check 
CHECK (action = ANY (ARRAY['INSERT'::text, 'UPDATE'::text, 'DELETE'::text, 'SECURE_ACCESS'::text, 'SELECT'::text]));