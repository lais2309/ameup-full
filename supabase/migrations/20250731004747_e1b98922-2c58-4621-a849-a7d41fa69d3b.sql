-- Adicionar campo tempo_evento na tabela suppliers_product
ALTER TABLE public.suppliers_product 
ADD COLUMN tempo_evento integer;

-- Comentário para documentar o campo
COMMENT ON COLUMN public.suppliers_product.tempo_evento IS 'Tempo de duração do evento em horas';