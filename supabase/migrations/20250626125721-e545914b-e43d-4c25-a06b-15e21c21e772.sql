
-- Remover todos os eventos da tabela event_simulations
DELETE FROM public.event_simulations;

-- Remover as colunas especificadas
ALTER TABLE public.event_simulations 
DROP COLUMN event_type,
DROP COLUMN location,
DROP COLUMN event_name,
DROP COLUMN event_address,
DROP COLUMN event_time,
DROP COLUMN contact_name,
DROP COLUMN contact_phone,
DROP COLUMN additional_info,
DROP COLUMN last_completed_step,
DROP COLUMN journey_status,
DROP COLUMN registration_complete;

-- Adicionar a coluna cep
ALTER TABLE public.event_simulations 
ADD COLUMN cep text;
