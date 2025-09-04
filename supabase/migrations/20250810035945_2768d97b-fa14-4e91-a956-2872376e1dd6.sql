-- Add selected_categories field to event_simulations table
ALTER TABLE public.event_simulations 
ADD COLUMN selected_categories TEXT[] DEFAULT NULL;