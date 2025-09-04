
-- Adicionar colunas para armazenar cardápios selecionados e valores nas simulações
ALTER TABLE public.event_simulations 
ADD COLUMN selected_suppliers JSONB DEFAULT '{}',
ADD COLUMN calculated_total NUMERIC DEFAULT 0;

-- Adicionar colunas similares na tabela de eventos
ALTER TABLE public.events 
ADD COLUMN selected_suppliers JSONB DEFAULT '{}';
