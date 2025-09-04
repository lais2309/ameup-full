-- Criar um admin de exemplo se não existir
INSERT INTO profiles (id, email, role, full_name, created_at, updated_at, version, is_active)
SELECT 
    gen_random_uuid(), 
    'admin@eventosimulator.com', 
    'admin', 
    'Administrador Sistema', 
    now(), 
    now(), 
    1, 
    true
WHERE NOT EXISTS (
    SELECT 1 FROM profiles WHERE email = 'admin@eventosimulator.com'
);