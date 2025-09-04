
-- Remove all data from event_simulations and events tables
DELETE FROM public.event_simulations;
DELETE FROM public.events;

-- Drop the categories_selected table and any related policies
DROP TABLE IF EXISTS public.categories_selected CASCADE;
