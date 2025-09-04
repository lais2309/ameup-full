-- Make chat-files bucket public to fix broken image URLs
UPDATE storage.buckets 
SET public = true 
WHERE id = 'chat-files';