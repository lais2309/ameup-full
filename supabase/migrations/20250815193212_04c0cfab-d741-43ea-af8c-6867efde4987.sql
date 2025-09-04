-- Adicionar campo event_code na tabela events
ALTER TABLE public.events 
ADD COLUMN event_code text UNIQUE;

-- Criar índice para melhor performance
CREATE INDEX idx_events_event_code ON public.events(event_code);

-- Comentário explicativo
COMMENT ON COLUMN public.events.event_code IS 'Código único do evento no formato PED000001, PED000002, etc.';