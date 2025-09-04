-- Adicionar campo delivery_supplier à tabela events para armazenar status específico por fornecedor
ALTER TABLE events ADD COLUMN IF NOT EXISTS delivery_supplier JSONB DEFAULT '[]'::jsonb;

-- Criar índice para melhorar performance de consultas no JSON
CREATE INDEX IF NOT EXISTS idx_events_delivery_supplier ON events USING gin(delivery_supplier);

-- Comentário explicativo
COMMENT ON COLUMN events.delivery_supplier IS 'JSON array contendo informações de entrega e status específico de cada fornecedor para o evento';