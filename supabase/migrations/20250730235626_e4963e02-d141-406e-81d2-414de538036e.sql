-- Verificar se existe algum admin, se não existir, criar um usuário admin padrão
-- Primeiro vamos verificar se já existe algum admin
DO $$
BEGIN
    -- Se não existe nenhum admin, vamos criar um email de exemplo que pode ser promovido
    IF NOT EXISTS (SELECT 1 FROM profiles WHERE role = 'admin') THEN
        -- Inserir um perfil admin de exemplo (o email pode ser atualizado depois)
        INSERT INTO profiles (id, email, role, full_name, created_at, updated_at, version, is_active)
        VALUES (
            gen_random_uuid(), 
            'admin@eventosimulator.com', 
            'admin', 
            'Administrador Sistema', 
            now(), 
            now(), 
            1, 
            true
        ) ON CONFLICT (email) DO UPDATE SET role = 'admin';
    END IF;
END $$;