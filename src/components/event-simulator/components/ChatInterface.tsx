
import React from 'react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, ChevronUp, ChevronDown, Bot } from "lucide-react";
import { ConversationItem } from "../types";
import { Skeleton } from "@/components/ui/skeleton";

interface ChatInterfaceProps {
  chatVisible: boolean;
  setChatVisible: (visible: boolean) => void;
  conversationHistory: ConversationItem[];
  isStreaming: boolean;
  streamingText: string;
  aiLoading: boolean;
  aiResponse: string | null;
  newMessage: string;
  setNewMessage: (message: string) => void;
  sendNewMessage: () => Promise<void>;
  getAIRecommendations: () => Promise<void>;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  chatVisible,
  setChatVisible,
  conversationHistory,
  isStreaming,
  streamingText,
  aiLoading,
  aiResponse,
  newMessage,
  setNewMessage,
  sendNewMessage,
  getAIRecommendations
}) => {
  const chatContainerRef = React.useRef<HTMLDivElement>(null);

  // Scroll to bottom whenever messages change
  React.useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [conversationHistory, isStreaming, streamingText]);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendNewMessage();
  };

  // Handle message input
  const handleKeyDown = async (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      await sendNewMessage();
    }
  };

  return (
    <div className="mt-6 border rounded-lg bg-white overflow-hidden">
      <div 
        className="flex items-center justify-between p-3 bg-primary/5 cursor-pointer"
        onClick={() => setChatVisible(!chatVisible)}
      >
        <div className="flex items-center gap-2">
          <Bot size={20} className="text-primary" />
          <h3 className="font-medium">Assistente virtual</h3>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          {chatVisible ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
        </Button>
      </div>

      {chatVisible && (
        <>
          <ScrollArea className="h-[300px]">
            <div 
              ref={chatContainerRef}
              className="p-4 space-y-4"
            >
            {conversationHistory.length === 0 && !aiResponse && !isStreaming && !aiLoading && (
              <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                <p>Ainda não há mensagens. Pergunte algo ao nosso assistente!</p>
                <Button 
                  variant="outline" 
                  className="mt-2"
                  onClick={() => getAIRecommendations()}
                  disabled={aiLoading}
                >
                  Receber recomendações
                </Button>
              </div>
            )}

            {/* Conversation history */}
            {conversationHistory.map((item, index) => (
              <div key={`message-${index}`} className="space-y-2">
                <div className="bg-blue-50 p-3 rounded-lg max-w-[80%] ml-auto">
                  <p className="text-sm">{item.user_message}</p>
                </div>
                {item.ai_response && (
                  <div className="bg-gray-100 p-3 rounded-lg max-w-[80%]">
                    <p className="text-sm whitespace-pre-line">{item.ai_response}</p>
                  </div>
                )}
              </div>
            ))}

            {/* Loading state */}
            {aiLoading && !isStreaming && (
              <div className="space-y-2">
                <Skeleton className="h-12 w-[80%]" />
                <Skeleton className="h-8 w-[60%]" />
                <Skeleton className="h-8 w-[70%]" />
              </div>
            )}

            {/* Streaming text */}
            {isStreaming && streamingText && (
              <div className="bg-gray-100 p-3 rounded-lg max-w-[80%]">
                <p className="text-sm whitespace-pre-line">{streamingText}</p>
              </div>
            )}
            </div>
          </ScrollArea>

          <form onSubmit={handleSubmit} className="border-t p-3 flex gap-2">
            <Textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Digite sua mensagem..."
              className="min-h-0 h-10 resize-none"
              disabled={aiLoading || isStreaming}
            />
            <Button 
              type="submit" 
              size="icon" 
              disabled={!newMessage.trim() || aiLoading || isStreaming}
            >
              <Send size={18} />
            </Button>
          </form>
        </>
      )}
    </div>
  );
};
