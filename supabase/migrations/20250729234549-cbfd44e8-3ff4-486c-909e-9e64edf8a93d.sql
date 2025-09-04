-- Create cake configuration tables
CREATE TABLE public.cake_sizes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  subtitle TEXT,
  serves TEXT,
  base_price NUMERIC NOT NULL DEFAULT 0,
  weight_kg NUMERIC,
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE public.cake_flavors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  is_premium BOOLEAN NOT NULL DEFAULT false,
  additional_price NUMERIC NOT NULL DEFAULT 0,
  available BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE public.cake_fillings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  filling_type TEXT NOT NULL CHECK (filling_type IN ('primary', 'secondary')),
  additional_price NUMERIC NOT NULL DEFAULT 0,
  available BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE public.cake_decorations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  is_special BOOLEAN NOT NULL DEFAULT false,
  additional_price NUMERIC NOT NULL DEFAULT 0,
  available BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.cake_sizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cake_flavors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cake_fillings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cake_decorations ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access
CREATE POLICY "Anyone can view cake sizes" ON public.cake_sizes FOR SELECT USING (true);
CREATE POLICY "Anyone can view cake flavors" ON public.cake_flavors FOR SELECT USING (true);
CREATE POLICY "Anyone can view cake fillings" ON public.cake_fillings FOR SELECT USING (true);
CREATE POLICY "Anyone can view cake decorations" ON public.cake_decorations FOR SELECT USING (true);

-- Insert initial data for cake sizes
INSERT INTO public.cake_sizes (id, name, subtitle, serves, base_price, weight_kg, order_index) VALUES
('6cm', '6cm', '10 cm', '5 fatias', 15.00, 0.3, 1),
('pp', 'PP', '1,2Kg', '16 fatias', 35.00, 1.2, 2),
('p', 'P', '2Kg', '24 fatias', 55.00, 2.0, 3),
('m', 'M', '3Kg', '36 fatias', 75.00, 3.0, 4),
('g', 'G', '4Kg', '48 fatias', 95.00, 4.0, 5),
('gg', 'GG', '5Kg', '60 fatias', 115.00, 5.0, 6);

-- Insert cake flavors
INSERT INTO public.cake_flavors (name, is_premium, additional_price, order_index) VALUES
('Baunilha', false, 0, 1),
('Chocolate 50%', false, 0, 2),
('Chocolate 70%', true, 5.00, 3),
('Red Velvet', true, 8.00, 4),
('Limão', false, 0, 5),
('Cenoura', false, 0, 6),
('Coco', false, 0, 7),
('Morango', true, 6.00, 8);

-- Insert cake fillings for primary
INSERT INTO public.cake_fillings (name, filling_type, additional_price, order_index) VALUES
('Brigadeiro Branco', 'primary', 0, 1),
('Brigadeiro Ninho', 'primary', 2.00, 2),
('Brigadeiro Tradicional', 'primary', 0, 3),
('Doce de Leite', 'primary', 3.00, 4),
('Nutella', 'primary', 8.00, 5),
('Ganache de Chocolate', 'primary', 4.00, 6),
('Creme de Morango', 'primary', 5.00, 7),
('Beijinho', 'primary', 1.00, 8);

-- Insert cake fillings for secondary
INSERT INTO public.cake_fillings (name, filling_type, additional_price, order_index) VALUES
('Brigadeiro Branco', 'secondary', 0, 1),
('Brigadeiro Ninho', 'secondary', 2.00, 2),
('Brigadeiro Tradicional', 'secondary', 0, 3),
('Doce de Leite', 'secondary', 3.00, 4),
('Nutella', 'secondary', 8.00, 5),
('Ganache de Chocolate', 'secondary', 4.00, 6),
('Creme de Morango', 'secondary', 5.00, 7),
('Beijinho', 'secondary', 1.00, 8),
('Frutas Vermelhas', 'secondary', 6.00, 9);

-- Insert cake decorations
INSERT INTO public.cake_decorations (name, is_special, additional_price, order_index) VALUES
('Listrado', false, 0, 1),
('Quadriculado', false, 0, 2),
('Liso', false, 0, 3),
('Degradê', true, 5.00, 4),
('Chantilly', false, 0, 5),
('Pasta Americana', true, 10.00, 6),
('Glacê Real', true, 8.00, 7),
('Flores de Açúcar', true, 15.00, 8);