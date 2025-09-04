import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MessageCircle, Send, User, Building, ArrowRight, X, Paperclip } from 'lucide-react';
import { useConversations } from '@/hooks/useConversations';
import { useSupplierAuth } from '@/hooks/useSupplierAuth';
import { useFileUpload } from '@/hooks/useFileUpload';
import { FilePreview, MessageFileDisplay } from '@/components/ui/file-preview';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Card } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';

interface EventChatBoxProps {
  event: {
    id: string;
    user_id: string;
    client_name: string;
  };
  supplierId: string;
  isOpen: boolean;
  onToggle: () => void;
  onNavigateToFullChat?: () => void;
}

export const EventChatBox = ({ 
  event, 
  supplierId, 
  isOpen, 
  onToggle,
  onNavigateToFullChat 
}: EventChatBoxProps) => {
  const [newMessage, setNewMessage] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useSupplierAuth();
  const navigate = useNavigate();
  
  const {
    conversations,
    messages,
    sending,
    sendMessage,
    createOrGetConversation,
    loadMessages
  } = useConversations();

  const { uploadFile, isUploading } = useFileUpload();

  // Find or create conversation for this event
  const conversation = conversations.find(
    conv => conv.event_id === event.id && conv.supplier_id === supplierId
  );

  const conversationMessages = conversation 
    ? messages.filter(msg => msg.conversation_id === conversation.id).slice(-5) // Show last 5 messages
    : [];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && conversationMessages.length > 0) {
      scrollToBottom();
    }
  }, [conversationMessages, isOpen]);

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && !selectedFile) || !user) return;

    try {
      let conversationId = conversation?.id;
      
      if (!conversationId) {
        // Create conversation if it doesn't exist
        conversationId = await createOrGetConversation(
          event.id,
          supplierId,
          event.user_id
        );
        // Load messages for new conversation
        await loadMessages(conversationId);
      }

      if (conversationId) {
        if (selectedFile) {
          // Upload file and send file message
          const messageId = crypto.randomUUID();
          const uploadResult = await uploadFile(selectedFile, conversationId, messageId);
          
          if (uploadResult) {
            await sendMessage(
              conversationId, 
              newMessage.trim() || selectedFile.name, 
              'supplier',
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
          await sendMessage(conversationId, newMessage, 'supplier');
        }
        setNewMessage('');
      }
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
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatMessageTime = (timestamp: string) => {
    return formatDistanceToNow(new Date(timestamp), { 
      addSuffix: true, 
      locale: ptBR 
    });
  };

  const handleNavigateToChat = async () => {
    try {
      let conversationId = conversation?.id;
      
      if (!conversationId && user) {
        // Create conversation if it doesn't exist
        conversationId = await createOrGetConversation(
          event.id,
          supplierId,
          event.user_id
        );
      }
      
      if (conversationId) {
        // Navigate to the chat tab with the conversation
        navigate(`/fornecedor/painel?tab=atendimento&conversation=${conversationId}`, { replace: true });
      } else {
        console.error('Could not create or find conversation');
      }
    } catch (error) {
      console.error('Error navigating to chat:', error);
    }
  };

  if (!isOpen) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={handleNavigateToChat}
        className="w-full mt-3 flex items-center gap-2 text-primary border-primary hover:bg-primary/5"
      >
        <MessageCircle className="h-4 w-4" />
        Conversar com Cliente
        {conversation && conversation.supplier_unread_count > 0 && (
          <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">
            {conversation.supplier_unread_count}
          </span>
        )}
      </Button>
    );
  }

  return (
    <Card className="mt-3 border-primary/20">
      <div className="p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-primary" />
            <h4 className="font-medium text-sm">Chat com {event.client_name}</h4>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleNavigateToChat}
              className="h-6 w-6 p-0 text-muted-foreground hover:text-primary"
              title="Ir para conversa completa"
            >
              <ArrowRight className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggle}
              className="h-6 w-6 p-0 text-muted-foreground hover:text-primary"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <div className="space-y-2 max-h-40 overflow-y-auto mb-3">
          {conversationMessages.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Inicie uma conversa com o cliente
            </p>
          ) : (
            conversationMessages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-2 ${
                  message.sender_type === 'supplier' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                    message.sender_type === 'supplier'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {message.sender_type === 'client' && (
                      <User className="h-3 w-3 mt-0.5 flex-shrink-0" />
                    )}
                    {message.sender_type === 'supplier' && (
                      <Building className="h-3 w-3 mt-0.5 flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      {message.message_type === 'image' || message.message_type === 'file' ? (
                        <div className="space-y-2">
                          <MessageFileDisplay
                            filename={message.metadata?.filename || 'Arquivo'}
                            fileUrl={message.metadata?.fileUrl || ''}
                            mimeType={message.metadata?.mimeType || ''}
                            fileSize={message.metadata?.fileSize}
                          />
                          {message.content !== message.metadata?.filename && (
                            <p className="leading-relaxed">{message.content}</p>
                          )}
                        </div>
                      ) : (
                        <p className="leading-relaxed">{message.content}</p>
                      )}
                      <p className={`text-xs mt-1 ${
                        message.sender_type === 'supplier' 
                          ? 'text-primary-foreground/70' 
                          : 'text-muted-foreground'
                      }`}>
                        {formatMessageTime(message.created_at)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="space-y-2">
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
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending || isUploading}
              className="px-2"
            >
              <Paperclip className="h-3 w-3" />
            </Button>
            
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={selectedFile ? "Adicione uma mensagem (opcional)..." : "Digite sua mensagem..."}
              disabled={sending || isUploading}
              className="text-sm"
            />
            
            <Button
              onClick={handleSendMessage}
              disabled={(!newMessage.trim() && !selectedFile) || sending || isUploading}
              size="sm"
              className="px-3"
            >
              <Send className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
};