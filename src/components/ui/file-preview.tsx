import { X, FileText, Download, Eye, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useState, useEffect, useRef } from "react";

interface FilePreviewProps {
  file: File;
  onRemove: () => void;
}

export const FilePreview = ({ file, onRemove }: FilePreviewProps) => {
  const [imageError, setImageError] = useState(false);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const isImage = file.type.startsWith('image/');
  const isPDF = file.type === 'application/pdf';
  
  // Create object URL on mount and cleanup on unmount
  useEffect(() => {
    if (isImage && file) {
      const url = URL.createObjectURL(file);
      setObjectUrl(url);
      
      return () => {
        URL.revokeObjectURL(url);
      };
    }
  }, [file, isImage]);
  
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (isImage) {
    return (
      <div className="flex items-center gap-2 p-2 bg-muted rounded-lg">
        {!imageError && objectUrl ? (
          <img 
            src={objectUrl} 
            alt="Preview" 
            className="h-8 w-8 object-cover rounded"
            onError={() => setImageError(true)}
            onLoad={() => setImageError(false)}
          />
        ) : (
          <div className="h-8 w-8 bg-muted-foreground/10 rounded flex items-center justify-center">
            <ImageIcon className="h-4 w-4 text-muted-foreground" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{file.name}</p>
          <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onRemove}
          className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    );
  }

  if (isPDF) {
    return (
      <div className="flex items-center gap-2 p-2 bg-muted rounded-lg">
        <div className="h-8 w-8 bg-red-100 rounded flex items-center justify-center">
          <FileText className="h-4 w-4 text-red-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{file.name}</p>
          <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onRemove}
          className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    );
  }

  return null;
};

interface MessageFileDisplayProps {
  filename: string;
  fileUrl: string;
  mimeType: string;
  fileSize?: number;
}

export const MessageFileDisplay = ({ 
  filename, 
  fileUrl, 
  mimeType, 
  fileSize 
}: MessageFileDisplayProps) => {
  const [showImageModal, setShowImageModal] = useState(false);
  const isImage = mimeType.startsWith('image/');
  const isPDF = mimeType === 'application/pdf';

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isImage) {
    return (
      <>
        <div className="max-w-xs">
          <img 
            src={fileUrl} 
            alt={filename}
            className="rounded-lg cursor-pointer hover:opacity-80 transition-opacity max-h-48 w-auto"
            onClick={() => setShowImageModal(true)}
            onError={(e) => {
              console.error('Error loading image:', fileUrl);
              e.currentTarget.style.opacity = '0.5';
              e.currentTarget.style.border = '2px dashed #ccc';
            }}
          />
          <div className="flex items-center justify-end mt-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowImageModal(true)}
              className="h-6 w-6 p-0"
            >
              <Eye className="h-3 w-3" />
            </Button>
          </div>
        </div>

        <Dialog open={showImageModal} onOpenChange={setShowImageModal}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>{filename}</DialogTitle>
            </DialogHeader>
            <div className="flex justify-center">
              <img 
                src={fileUrl} 
                alt={filename}
                className="max-w-full max-h-[70vh] object-contain"
                onError={(e) => {
                  console.error('Error loading image in modal:', fileUrl);
                  e.currentTarget.style.opacity = '0.5';
                }}
              />
            </div>
            <div className="flex justify-center gap-2 pt-4">
              <Button onClick={handleDownload} variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  if (isPDF) {
    return (
      <div className="flex items-center gap-3 p-3 bg-muted rounded-lg max-w-xs">
        <div className="h-10 w-10 bg-red-100 rounded flex items-center justify-center flex-shrink-0">
          <FileText className="h-5 w-5 text-red-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{filename}</p>
          {fileSize && (
            <p className="text-xs text-muted-foreground">{formatFileSize(fileSize)}</p>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDownload}
          className="flex-shrink-0"
        >
          <Download className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return null;
};