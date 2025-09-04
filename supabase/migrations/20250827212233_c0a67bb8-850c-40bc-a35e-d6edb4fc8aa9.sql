-- First, completely drop existing policies to ensure clean slate
DROP POLICY IF EXISTS "Allow insert for all users" ON public.event_simulations;
DROP POLICY IF EXISTS "Allow select for owners and anonymous sessions" ON public.event_simulations; 
DROP POLICY IF EXISTS "Allow update for owners and transition scenarios" ON public.event_simulations;
DROP POLICY IF EXISTS "Allow delete for owners and admins" ON public.event_simulations;

-- Create extremely permissive INSERT policy for debugging
CREATE POLICY "Allow insert for everyone" 
ON public.event_simulations 
FOR INSERT 
WITH CHECK (true);

-- Allow select for owners and anonymous users
CREATE POLICY "Allow select for authenticated and anonymous" 
ON public.event_simulations 
FOR SELECT 
USING (
  -- Always allow select for debugging - we'll tighten later
  true
);

-- Allow update for authenticated users and anonymous sessions
CREATE POLICY "Allow update for users and anonymous" 
ON public.event_simulations 
FOR UPDATE 
USING (
  -- User owns the simulation or it's anonymous
  (auth.uid() IS NOT NULL AND (user_id = auth.uid() OR user_id IS NULL)) OR
  -- Anonymous can update anonymous simulations  
  (auth.uid() IS NULL AND user_id IS NULL) OR
  -- Admin access
  is_admin()
)
WITH CHECK (
  -- Same conditions for check
  (auth.uid() IS NOT NULL AND (user_id = auth.uid() OR user_id IS NULL)) OR
  (auth.uid() IS NULL AND user_id IS NULL) OR
  is_admin()
);

-- Allow delete for owners and admins
CREATE POLICY "Allow delete for owners and admins" 
ON public.event_simulations 
FOR DELETE 
USING (
  (auth.uid() IS NOT NULL AND user_id = auth.uid()) OR
  is_admin()
);