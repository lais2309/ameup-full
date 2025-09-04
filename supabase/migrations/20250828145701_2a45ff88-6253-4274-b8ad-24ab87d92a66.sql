-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS update_conversation_on_message_insert ON public.messages;

-- Update the function to properly handle unread counters
CREATE OR REPLACE FUNCTION public.update_conversation_timestamp()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  UPDATE public.conversations 
  SET 
    last_message_at = NEW.created_at,
    updated_at = now(),
    -- Reset sender's unread count and increment receiver's count
    client_unread_count = CASE 
      WHEN NEW.sender_type = 'supplier' THEN client_unread_count + 1 
      ELSE 0  -- Reset client unread count when client sends message
    END,
    supplier_unread_count = CASE 
      WHEN NEW.sender_type = 'client' THEN supplier_unread_count + 1 
      ELSE 0  -- Reset supplier unread count when supplier sends message
    END
  WHERE id = NEW.conversation_id;
  
  RETURN NEW;
END;
$function$;

-- Create trigger to execute after message insert
CREATE TRIGGER update_conversation_on_message_insert
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_conversation_timestamp();