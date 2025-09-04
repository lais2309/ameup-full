import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface FileUploadResult {
  url: string;
  filename: string;
  fileSize: number;
  mimeType: string;
}

export const useFileUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const validateFile = (file: File): boolean => {
    // Tipos permitidos
    const allowedTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'application/pdf'
    ];

    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Tipo de arquivo não suportado",
        description: "Apenas imagens (JPG, PNG, GIF) e PDFs são permitidos.",
        variant: "destructive"
      });
      return false;
    }

    // Tamanho máximo: 10MB
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        title: "Arquivo muito grande",
        description: "O arquivo deve ter no máximo 10MB.",
        variant: "destructive"
      });
      return false;
    }

    return true;
  };

  const uploadFile = async (
    file: File, 
    conversationId: string, 
    messageId: string
  ): Promise<FileUploadResult | null> => {
    if (!validateFile(file)) {
      return null;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Generate unique filename to avoid conflicts
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substring(2, 15);
      const fileExtension = file.name.split('.').pop();
      const uniqueFilename = `${timestamp}_${randomId}.${fileExtension}`;
      
      // Caminho do arquivo: conversation_id/message_id/filename
      const filePath = `${conversationId}/${messageId}/${uniqueFilename}`;

      console.log('Uploading file to:', filePath);

      const { data, error } = await supabase.storage
        .from('chat-files')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true // Allow overwriting if needed
        });

      if (error) {
        console.error('Erro no upload:', error);
        toast({
          title: "Erro no upload",
          description: error.message || "Não foi possível enviar o arquivo. Tente novamente.",
          variant: "destructive"
        });
        return null;
      }

      // Obter URL pública do arquivo (bucket é público agora)
      const { data: urlData } = supabase.storage
        .from('chat-files')
        .getPublicUrl(data.path);

      console.log('File uploaded successfully:', urlData.publicUrl);
      
      setUploadProgress(100);
      
      toast({
        title: "Arquivo enviado",
        description: `${file.name} foi enviado com sucesso.`,
      });
      
      return {
        url: urlData.publicUrl,
        filename: file.name,
        fileSize: file.size,
        mimeType: file.type
      };

    } catch (error) {
      console.error('Erro no upload:', error);
      toast({
        title: "Erro no upload",
        description: "Erro inesperado ao enviar arquivo. Tente novamente.",
        variant: "destructive"
      });
      return null;
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  return {
    uploadFile,
    isUploading,
    uploadProgress,
    validateFile
  };
};