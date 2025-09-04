-- Corrigir política RLS para permitir updates anônimos em event_simulations
-- Problema: A política atual não permite que usuários anônimos atualizem simulações onde user_id IS NULL

-- Remover a política atual de update
DROP POLICY "Users can update their own event simulations" ON event_simulations;

-- Criar nova política que permite updates anônimos para simulações sem user_id
CREATE POLICY "Users can update accessible event simulations" 
ON event_simulations 
FOR UPDATE 
USING (
    is_admin() OR 
    ((auth.uid() IS NOT NULL) AND (user_id = auth.uid())) OR 
    ((auth.uid() IS NULL) AND (user_id IS NULL))
)
WITH CHECK (
    is_admin() OR 
    ((auth.uid() IS NOT NULL) AND (user_id = auth.uid())) OR 
    ((auth.uid() IS NULL) AND (user_id IS NULL))
);