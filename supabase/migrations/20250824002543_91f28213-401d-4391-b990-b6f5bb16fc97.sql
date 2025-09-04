
INSERT INTO public.payment_api_errors (code, message, custom_message, http_status, created_at) VALUES
('INVALID_NUMBER', 'Invalid card number', 'Número do cartão inválido', 400, now()),
('INVALID_SECURITY_CODE', 'Invalid field securityCode. You must pass a value with 3, 4 or none digits', 'Código de segurança inválido. Deve conter 3 ou 4 dígitos', 400, now()),
('INVALID_EXPIRATION_MONTH', 'Invalid field expMonth. You must pass a value between 1 and 12', 'Mês de expiração inválido. Deve ser um valor entre 1 e 12', 400, now()),
('INVALID_EXPIRATION_YEAR', 'Invalid field expYear. You must pass a value with 4 digits', 'Ano de expiração inválido. Deve conter 4 dígitos', 400, now()),
('INVALID_PUBLIC_KEY', 'Invalid publicKey', 'Chave pública inválida', 400, now()),
('INVALID_HOLDER', 'Invalid holder', 'Nome do portador inválido', 400, now());
