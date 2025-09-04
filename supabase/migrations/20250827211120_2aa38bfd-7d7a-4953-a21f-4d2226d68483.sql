-- Create auxiliary function to check simulation access
CREATE OR REPLACE FUNCTION public.can_access_simulation(simulation_id uuid, check_user_id uuid DEFAULT NULL, check_session_id text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
  -- Check if simulation exists and user has access
  RETURN EXISTS (
    SELECT 1 
    FROM public.event_simulations es
    WHERE es.id = simulation_id
    AND (
      -- User owns the simulation
      (check_user_id IS NOT NULL AND es.user_id = check_user_id) OR
      -- Anonymous access via session
      (check_session_id IS NOT NULL AND es.user_id IS NULL AND es.session_info ->> 'sessionId' = check_session_id) OR
      -- Admin access
      (check_user_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.profiles WHERE id = check_user_id AND role = 'admin'
      ))
    )
  );
END;
$$;

-- Drop existing policies for event_simulations
DROP POLICY IF EXISTS "Allow insert for anonymous and authenticated users" ON public.event_simulations;
DROP POLICY IF EXISTS "Allow select for anonymous and authenticated users" ON public.event_simulations;
DROP POLICY IF EXISTS "Allow update for anonymous transition and authenticated users" ON public.event_simulations;
DROP POLICY IF EXISTS "Allow delete for authenticated users and admins" ON public.event_simulations;
DROP POLICY IF EXISTS "Admins can manage all event simulations" ON public.event_simulations;
DROP POLICY IF EXISTS "Admins can view all event simulations" ON public.event_simulations;

-- Create new simplified and secure policies
CREATE POLICY "Allow insert for all users" 
ON public.event_simulations 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Allow select for owners and anonymous sessions" 
ON public.event_simulations 
FOR SELECT 
USING (
  -- User owns the simulation
  (auth.uid() IS NOT NULL AND user_id = auth.uid()) OR
  -- Anonymous access via session
  (auth.uid() IS NULL AND user_id IS NULL AND session_info ->> 'sessionId' = COALESCE((current_setting('request.headers', true)::json ->> 'x-session-id'), '')) OR
  -- Admin access
  is_admin()
);

CREATE POLICY "Allow update for owners and transition scenarios" 
ON public.event_simulations 
FOR UPDATE 
USING (
  -- User owns the simulation
  (auth.uid() IS NOT NULL AND user_id = auth.uid()) OR
  -- Allow anonymous to authenticated transition (simulation has no user_id yet)
  (auth.uid() IS NOT NULL AND user_id IS NULL) OR
  -- Anonymous session access
  (auth.uid() IS NULL AND user_id IS NULL) OR
  -- Admin access
  is_admin()
)
WITH CHECK (
  -- User can claim anonymous simulation or update their own
  (auth.uid() IS NOT NULL AND (user_id = auth.uid() OR user_id IS NULL)) OR
  -- Anonymous can update anonymous simulations
  (auth.uid() IS NULL AND user_id IS NULL) OR
  -- Admin access
  is_admin()
);

CREATE POLICY "Allow delete for owners and admins" 
ON public.event_simulations 
FOR DELETE 
USING (
  -- User owns the simulation
  (auth.uid() IS NOT NULL AND user_id = auth.uid()) OR
  -- Admin access
  is_admin()
);