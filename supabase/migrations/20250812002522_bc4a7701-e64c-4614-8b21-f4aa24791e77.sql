-- Drop existing policies for event_simulations
DROP POLICY IF EXISTS "Users can create their own simulations" ON public.event_simulations;
DROP POLICY IF EXISTS "Users can view their own simulations" ON public.event_simulations;
DROP POLICY IF EXISTS "Users can update their own simulations" ON public.event_simulations;
DROP POLICY IF EXISTS "Users can delete their own simulations" ON public.event_simulations;

-- Create new policies that support both anonymous and authenticated users

-- INSERT policy: Allow both anonymous (user_id IS NULL) and authenticated users (user_id = auth.uid())
CREATE POLICY "Allow insert for anonymous and authenticated users" 
ON public.event_simulations 
FOR INSERT 
WITH CHECK (
  (auth.uid() IS NULL AND user_id IS NULL) OR  -- Anonymous users
  (auth.uid() IS NOT NULL AND user_id = auth.uid())  -- Authenticated users
);

-- SELECT policy: Allow access based on session for anonymous, user_id for authenticated, and admins can see all
CREATE POLICY "Allow select for anonymous and authenticated users" 
ON public.event_simulations 
FOR SELECT 
USING (
  (auth.uid() IS NULL AND user_id IS NULL) OR  -- Anonymous users can see simulations without user_id
  (auth.uid() IS NOT NULL AND user_id = auth.uid()) OR  -- Authenticated users can see their own
  is_admin()  -- Admins can see all
);

-- UPDATE policy: Allow transition from anonymous to authenticated and authenticated users can update their own
CREATE POLICY "Allow update for anonymous transition and authenticated users" 
ON public.event_simulations 
FOR UPDATE 
USING (
  (user_id IS NULL) OR  -- Allow updating anonymous simulations (for linking to user)
  (auth.uid() IS NOT NULL AND user_id = auth.uid()) OR  -- Authenticated users can update their own
  is_admin()  -- Admins can update all
)
WITH CHECK (
  (auth.uid() IS NOT NULL AND user_id = auth.uid()) OR  -- Must assign to current user
  is_admin()  -- Admins can update to any user
);

-- DELETE policy: Allow authenticated users to delete their own and admins to delete any
CREATE POLICY "Allow delete for authenticated users and admins" 
ON public.event_simulations 
FOR DELETE 
USING (
  (auth.uid() IS NOT NULL AND user_id = auth.uid()) OR  -- Authenticated users can delete their own
  is_admin()  -- Admins can delete any
);