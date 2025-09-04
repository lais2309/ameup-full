
import React, { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageSquare, Send, Clock, Calendar, Loader2, Paperclip } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useConversations } from "@/hooks/useConversations";
import { useSupplierData } from "@/hooks/useSupplierData";
import { useFileUpload } from "@/hooks/useFileUpload";
import { FilePreview, MessageFileDisplay } from "@/components/ui/file-preview";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface OngoingEventsChatProps {
  selectedConversationId?: string | null;
}

export const OngoingEventsChat = ({ selectedConversationId }: OngoingEventsChatProps) => {
  const { user } = useAuth();
  const { supplierInfo } = useSupplierData();
  const [selectedConversationIdState, setSelectedConversationIdState] = useState<string | null>(selectedConversationId || null);
  const [newMessage, setNewMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { 
    conversations, 
    messages, 
    loading, 
    sending, 
    loadMessages, 
    sendMessage,
    markMessagesAsRead
  } = useConversations(undefined, supplierInfo?.id);

  const { uploadFile, isUploading } = useFileUpload();

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Auto-select conversation when selectedConversationId is provided
  useEffect(() => {
    if (selectedConversationId) {
      setSelectedConversationIdState(selectedConversationId);
      handleConversationClick(selectedConversationId);
    }
  }, [selectedConversationId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [messages]);

  const handleConversationClick = async (conversationId: string) => {
    setSelectedConversationIdState(conversationId);
    await loadMessages(conversationId);
    await markMessagesAsRead(conversationId);
  };

  const handleSendMessage = async () => {
    if (!selectedConversationIdState || (!newMessage.trim() && !selectedFile)) return;
    
    try {
      if (selectedFile) {
        // Upload file and send file message
        const messageId = crypto.randomUUID();
        const uploadResult = await uploadFile(selectedFile, selectedConversationIdState, messageId);
        
        if (uploadResult) {
          await sendMessage(
            selectedConversationIdState, 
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
        await sendMessage(selectedConversationIdState, newMessage, 'supplier');
      }
      setNewMessage("");
      // Scroll to bottom after sending message
      setTimeout(scrollToBottom, 100);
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

  const selectedConversation = conversations.find(c => c.id === selectedConversationIdState);
  
  const formatMessageTime = (timestamp: string) => {
    return format(new Date(timestamp), "HH:mm", { locale: ptBR });
  };

  const formatConversationDate = (timestamp: string) => {
    return format(new Date(timestamp), "dd/MM", { locale: ptBR });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Carregando conversas...</span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
      {/* Conversations List */}
      <Card className="lg:col-span-1">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Histórico de Conversas
            {conversations.length > 0 && (
              <Badge variant="secondary" className="ml-auto">
                {conversations.length}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[500px]">
            {conversations.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p className="font-medium">Nenhuma conversa ainda</p>
                <p className="text-sm">Suas conversas com clientes aparecerão aqui.</p>
              </div>
            ) : (
              <div className="space-y-2 p-4">
                {conversations.map((conversation) => (
                  <div
                    key={conversation.id}
                    onClick={() => handleConversationClick(conversation.id)}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors hover:bg-muted/50 ${
                      selectedConversationIdState === conversation.id ? 'bg-muted border-primary' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`font-medium text-sm truncate ${
                            conversation.supplier_unread_count > 0 ? 'text-foreground' : 'text-muted-foreground'
                          }`}>
                            {conversation.client_name || 'Cliente'}
                          </p>
                          {conversation.supplier_unread_count > 0 && (
                            <Badge variant="destructive" className="text-xs px-1.5 py-0.5">
                              {conversation.supplier_unread_count} nova{conversation.supplier_unread_count > 1 ? 's' : ''}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          <p className="text-xs text-muted-foreground">
                            {conversation.event_code}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          <p className="text-xs text-muted-foreground">
                            {conversation.last_message_at 
                              ? formatConversationDate(conversation.last_message_at)
                              : formatConversationDate(conversation.created_at)
                            }
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Chat Area */}
      <Card className="lg:col-span-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">
            {selectedConversation 
              ? `Chat com ${selectedConversation.client_name || 'Cliente'}`
              : 'Selecione uma conversa'
            }
          </CardTitle>
          {selectedConversation && (
            <p className="text-sm text-muted-foreground">
              Evento: {selectedConversation.event_code} • {selectedConversation.event_date ? format(new Date(selectedConversation.event_date), "dd/MM/yyyy", { locale: ptBR }) : ''}
            </p>
          )}
        </CardHeader>
        <CardContent className="flex flex-col h-[500px]">
          {!selectedConversationIdState ? (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Selecione uma conversa para começar</p>
              </div>
            </div>
          ) : (
            <>
              {/* Messages Area */}
              <ScrollArea className="flex-1 mb-4">
                {messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    <p>Nenhuma mensagem ainda</p>
                  </div>
                ) : (
                  <div className="space-y-4 p-2">
                    {messages.map((message) => {
                      const isFromSupplier = message.sender_type === 'supplier';
                      
                      return (
                        <div
                          key={message.id}
                          className={`flex ${isFromSupplier ? 'justify-end' : 'justify-start'}`}
                        >
                            <div
                              className={`max-w-[80%] rounded-lg px-3 py-2 ${
                                isFromSupplier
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
                                isFromSupplier ? 'text-primary-foreground/70' : 'text-muted-foreground/70'
                              }`}>
                                {formatMessageTime(message.created_at)}
                              </p>
                            </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </ScrollArea>

              {/* Message Input */}
              <div className="space-y-2 border-t pt-4">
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
                    disabled={sending || isUploading}
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={selectedFile ? "Adicione uma mensagem (opcional)..." : "Digite sua mensagem..."}
                    disabled={sending || isUploading}
                    className="flex-1"
                  />
                  
                  <Button
                    onClick={handleSendMessage}
                    disabled={(sending || isUploading || (!newMessage.trim() && !selectedFile))}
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
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
