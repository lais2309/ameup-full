-- Fix RLS UPDATE policy for event_simulations to allow anonymous users to update their simulations
DROP POLICY IF EXISTS "Allow update for anonymous transition and authenticated users" ON public.event_simulations;

CREATE POLICY "Allow update for anonymous transition and authenticated users" 
ON public.event_simulations 
FOR UPDATE 
USING (
  (user_id IS NULL) OR 
  ((auth.uid() IS NOT NULL) AND (user_id = auth.uid())) OR 
  is_admin()
)
WITH CHECK (
  ((auth.uid() IS NULL) AND (user_id IS NULL)) OR 
  ((auth.uid() IS NOT NULL) AND (user_id = auth.uid())) OR 
  is_admin()
);