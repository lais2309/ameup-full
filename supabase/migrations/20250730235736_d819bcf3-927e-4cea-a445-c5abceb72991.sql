-- Criar um perfil admin de exemplo
-- Primeiro inserir como cliente, depois atualizar para admin
INSERT INTO profiles (id, email, role, full_name, created_at, updated_at, version, is_active)
SELECT 
    gen_random_uuid(), 
    'admin@eventosimulator.com', 
    'client', 
    'Administrador Sistema', 
    now(), 
    now(), 
    1, 
    true
WHERE NOT EXISTS (
    SELECT 1 FROM profiles WHERE email = 'admin@eventosimulator.com'
);

-- Agora atualizar para admin
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'admin@eventosimulator.com';