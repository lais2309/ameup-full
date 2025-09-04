-- Insert PagBank environment variables if they don't exist
INSERT INTO public.environment_variables (environment, token, service_url, is_active)
SELECT 'pagbank', 'YOUR_PAGBANK_TOKEN_HERE', 'https://sandbox.api.pagseguro.com/v4/', true
WHERE NOT EXISTS (
  SELECT 1 FROM public.environment_variables WHERE environment = 'pagbank'
);