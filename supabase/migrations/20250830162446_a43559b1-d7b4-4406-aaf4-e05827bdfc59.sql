-- Add RLS policy to allow service role to access events for payment processing
CREATE POLICY "Service role can access events for payment processing" 
ON public.events 
FOR SELECT 
USING (auth.role() = 'service_role');

-- Also allow service role to update events for payment status changes
CREATE POLICY "Service role can update events for payment processing" 
ON public.events 
FOR UPDATE 
USING (auth.role() = 'service_role');