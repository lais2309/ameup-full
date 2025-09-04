-- Create storage bucket for chat files
INSERT INTO storage.buckets (id, name, public) VALUES ('chat-files', 'chat-files', false);

-- Create RLS policies for chat files bucket
CREATE POLICY "Users can upload files to their conversations"
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'chat-files' 
  AND auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM conversations 
    WHERE conversations.id::text = (storage.foldername(name))[1]
    AND (conversations.client_id = auth.uid() OR EXISTS (
      SELECT 1 FROM suppliers 
      WHERE suppliers.id = conversations.supplier_id 
      AND suppliers.user_id = auth.uid()
    ))
  )
);

CREATE POLICY "Users can view files from their conversations"
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'chat-files' 
  AND auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM conversations 
    WHERE conversations.id::text = (storage.foldername(name))[1]
    AND (conversations.client_id = auth.uid() OR EXISTS (
      SELECT 1 FROM suppliers 
      WHERE suppliers.id = conversations.supplier_id 
      AND suppliers.user_id = auth.uid()
    ))
  )
);

CREATE POLICY "Users can delete files from their conversations"
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'chat-files' 
  AND auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM conversations 
    WHERE conversations.id::text = (storage.foldername(name))[1]
    AND (conversations.client_id = auth.uid() OR EXISTS (
      SELECT 1 FROM suppliers 
      WHERE suppliers.id = conversations.supplier_id 
      AND suppliers.user_id = auth.uid()
    ))
  )
);