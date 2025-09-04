
import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Send, ArrowLeft, Loader2, Paperclip } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useConversations } from "@/hooks/useConversations";
import { useFileUpload } from "@/hooks/useFileUpload";
import { FilePreview, MessageFileDisplay } from "@/components/ui/file-preview";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventId: string;
  supplierId: string;
  supplierName: string;
  supplierLogo?: string;
}

export const ChatModal = ({ 
  isOpen, 
  onClose, 
  eventId, 
  supplierId, 
  supplierName,
  supplierLogo 
}: ChatModalProps) => {
  const { user } = useAuth();
  const [newMessage, setNewMessage] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { 
    messages, 
    loading, 
    sending, 
    loadMessages, 
    sendMessage, 
    createOrGetConversation 
  } = useConversations();

  const { uploadFile, isUploading } = useFileUpload();

  // Initialize conversation when modal opens
  useEffect(() => {
    if (isOpen && user && eventId && supplierId) {
      initializeConversation();
    }
  }, [isOpen, user, eventId, supplierId]);

  // Load messages when conversation is ready
  useEffect(() => {
    if (conversationId) {
      loadMessages(conversationId);
    }
  }, [conversationId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const initializeConversation = async () => {
    if (!user) return;
    
    const convId = await createOrGetConversation(eventId, supplierId, user.id);
    setConversationId(convId);
  };

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && !selectedFile) || !conversationId) return;
    
    try {
      if (selectedFile) {
        // Upload file and send file message
        const messageId = crypto.randomUUID();
        const uploadResult = await uploadFile(selectedFile, conversationId, messageId);
        
        if (uploadResult) {
          await sendMessage(
            conversationId, 
            newMessage.trim() || selectedFile.name, 
            'client',
            selectedFile.type.startsWith('image/') ? 'image' : 'file',
            {
              filename: uploadResult.filename,
              fileSize: uploadResult.fileSize,
              fileUrl: uploadResult.url,
              mimeType: uploadResult.mimeType
            }
          );
        }
        setSelectedFile(null);
      } else {
        // Send text message
        await sendMessage(conversationId, newMessage, 'client');
      }
      
      setNewMessage("");
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
    e.target.value = '';
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatMessageTime = (timestamp: string) => {
    return format(new Date(timestamp), "HH:mm", { locale: ptBR });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md h-[600px] flex flex-col p-0">
        <DialogHeader className="p-4 border-b">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            
            <Avatar className="w-10 h-10">
              <AvatarImage src={supplierLogo} alt={supplierName} />
              <AvatarFallback>
                {supplierName?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            <div>
              <DialogTitle className="text-sm">{supplierName}</DialogTitle>
              <p className="text-xs text-muted-foreground">Chat do evento</p>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 flex flex-col min-h-0">
          <ScrollArea ref={scrollRef} className="flex-1 p-4">
            {loading ? (
              <div className="flex justify-center items-center h-32">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <p>Nenhuma mensagem ainda.</p>
                <p className="text-sm">Envie uma mensagem para começar a conversa!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message) => {
                  const isFromUser = message.sender_type === 'client';
                  
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isFromUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-lg px-3 py-2 ${
                          isFromUser
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {message.message_type === 'image' || message.message_type === 'file' ? (
                          <div className="space-y-2">
                            <MessageFileDisplay
                              filename={message.metadata?.filename || 'Arquivo'}
                              fileUrl={message.metadata?.fileUrl || ''}
                              mimeType={message.metadata?.mimeType || ''}
                              fileSize={message.metadata?.fileSize}
                            />
                            {message.content !== message.metadata?.filename && (
                              <p className="text-sm">{message.content}</p>
                            )}
                          </div>
                        ) : (
                          <p className="text-sm">{message.content}</p>
                        )}
                        <p className={`text-xs mt-1 ${
                          isFromUser ? 'text-primary-foreground/70' : 'text-muted-foreground/70'
                        }`}>
                          {formatMessageTime(message.created_at)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>

          <div className="p-4 border-t space-y-2">
            {selectedFile && (
              <FilePreview file={selectedFile} onRemove={handleRemoveFile} />
            )}
            
            <div className="flex gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileSelect}
                className="hidden"
              />
              
              <Button
                variant="ghost"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                disabled={sending || isUploading || !conversationId}
                className="flex-shrink-0"
              >
                <Paperclip className="h-4 w-4" />
              </Button>
              
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={selectedFile ? "Adicione uma mensagem (opcional)..." : "Digite sua mensagem..."}
                disabled={sending || isUploading || !conversationId}
                className="flex-1"
              />
              
              <Button
                onClick={handleSendMessage}
                disabled={sending || isUploading || (!newMessage.trim() && !selectedFile) || !conversationId}
                size="icon"
              >
                {sending || isUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
