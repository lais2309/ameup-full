
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, X, Send } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

interface FloatingChatProps {
  eventId: string;
}

interface Message {
  id: string;
  sender: string;
  message: string;
  timestamp: Date;
  isSupplier: boolean;
}

const FloatingChat = ({ eventId }: FloatingChatProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [unreadCount, setUnreadCount] = useState(2);
  const [replyingToMessageId, setReplyingToMessageId] = useState<string | null>(null);

  // Mock messages for demonstration
  useEffect(() => {
    const mockMessages: Message[] = [
      {
        id: "1",
        sender: "Doces & Sabores",
        message: "Olá! Confirmo o horário do seu evento para às 18h. Precisa de algum ajuste no cardápio?",
        timestamp: new Date(Date.now() - 30 * 60 * 1000),
        isSupplier: true
      },
      {
        id: "2", 
        sender: "Salgados Premium",
        message: "Boa tarde! Gostaria de confirmar se mantemos os 50 convidados para o evento de sábado?",
        timestamp: new Date(Date.now() - 15 * 60 * 1000),
        isSupplier: true
      }
    ];
    setMessages(mockMessages);
  }, []);

  const handleSendMessage = (replyToMessageId?: string) => {
    if (!newMessage.trim()) return;

    const message: Message = {
      id: Date.now().toString(),
      sender: "Você",
      message: newMessage,
      timestamp: new Date(),
      isSupplier: false
    };

    setMessages(prev => [...prev, message]);
    setNewMessage("");
    setReplyingToMessageId(null);
  };

  const handleToggleChat = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      setUnreadCount(0);
    }
  };

  const handleReplyToMessage = (messageId: string) => {
    setReplyingToMessageId(messageId);
  };

  const formatTime = (timestamp: Date) => {
    return timestamp.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {!isOpen && (
        <Button
          onClick={handleToggleChat}
          className="rounded-full w-16 h-16 bg-orange-500 hover:bg-orange-600 text-white relative"
        >
          <MessageSquare className="h-6 w-6" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-2 -right-2 bg-red-500 text-white min-w-[24px] h-6 rounded-full flex items-center justify-center text-xs">
              {unreadCount}
            </Badge>
          )}
        </Button>
      )}

      {isOpen && (
        <Card className="w-80 h-96 flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Chat com Fornecedores</h3>
                <p className="text-sm text-muted-foreground">
                  {messages.filter(m => m.isSupplier).length} mensagens dos fornecedores
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleToggleChat}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          
          <CardContent className="flex-1 flex flex-col p-0">
            <ScrollArea className="flex-1 px-4">
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.isSupplier ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-lg p-3 ${
                        message.isSupplier
                          ? 'bg-gray-100 text-gray-800'
                          : 'bg-orange-500 text-white'
                      }`}
                    >
                      {message.isSupplier && (
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-xs font-medium text-orange-600">
                            {message.sender}
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-xs"
                            onClick={() => handleReplyToMessage(message.id)}
                          >
                            Responder
                          </Button>
                        </div>
                      )}
                      <p className="text-sm">{message.message}</p>
                      <p className={`text-xs mt-1 ${
                        message.isSupplier ? 'text-gray-500' : 'text-orange-100'
                      }`}>
                        {formatTime(message.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
            
            <div className="p-4 border-t">
              {replyingToMessageId && (
                <div className="mb-2 p-2 bg-orange-50 rounded text-sm">
                  <span className="text-orange-600 font-medium">
                    Respondendo para: {messages.find(m => m.id === replyingToMessageId)?.sender}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-2 h-4 w-4 p-0"
                    onClick={() => setReplyingToMessageId(null)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              )}
              <div className="flex gap-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Digite sua mensagem..."
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage(replyingToMessageId || undefined)}
                  className="flex-1"
                />
                <Button
                  onClick={() => handleSendMessage(replyingToMessageId || undefined)}
                  size="icon"
                  className="bg-orange-500 hover:bg-orange-600 text-white"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default FloatingChat;
