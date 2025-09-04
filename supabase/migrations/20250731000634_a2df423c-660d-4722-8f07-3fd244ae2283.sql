-- Remover constraint atual que impede role 'admin'
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

-- Criar nova constraint incluindo 'admin'
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
    CHECK (role = ANY (ARRAY['client'::text, 'supplier'::text, 'admin'::text]));

-- Atualizar o usuário específico para admin
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'fe.gustavo@hotmail.com';