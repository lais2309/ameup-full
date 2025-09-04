
import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send } from "lucide-react";
import { ConversationItem } from "./types";

export interface AIChatProps {
  onSendMessage: (message?: string) => Promise<void>;
  conversation: ConversationItem[];
  loading: boolean;
  newMessageText: string;
  setNewMessageText: (text: string) => void;
  streamingText: string;
  isStreaming: boolean;
  className?: string;
}

const AIChat: React.FC<AIChatProps> = ({
  onSendMessage,
  conversation,
  loading,
  newMessageText,
  setNewMessageText,
  streamingText,
  isStreaming,
  className = "",
}) => {
  // Handle message submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSendMessage();
  };

  // Handle Enter key to send message
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey && newMessageText.trim()) {
      e.preventDefault();
      onSendMessage();
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-xl overflow-hidden ${className}`}>
      <div className="p-4 bg-primary/10">
        <h3 className="font-bold text-lg text-primary">Converse com o Assistente</h3>
        <p className="text-sm text-gray-600">
          Tire suas dúvidas sobre o evento ou fornecedores
        </p>
      </div>

      {/* Conversation history */}
      <div className="p-4 h-96 overflow-y-auto flex flex-col gap-4 bg-gray-50">
        {conversation.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <p>Envie uma mensagem para começar a conversa</p>
          </div>
        ) : (
          conversation.map((item, index) => (
            <div key={index} className="space-y-3">
              {/* User message */}
              <div className="flex justify-end">
                <div className="bg-primary/90 text-white p-3 rounded-lg max-w-[80%]">
                  {item.user_message}
                </div>
              </div>
              
              {/* AI response */}
              {item.ai_response && (
                <div className="flex">
                  <div className="bg-gray-100 p-3 rounded-lg max-w-[80%] whitespace-pre-wrap">
                    {item.ai_response}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
        
        {/* Streaming message */}
        {isStreaming && (
          <div className="flex">
            <div className="bg-gray-100 p-3 rounded-lg max-w-[80%] whitespace-pre-wrap">
              {streamingText || (
                <div className="flex items-center gap-2">
                  <span className="animate-pulse">•</span>
                  <span className="animate-pulse delay-100">•</span>
                  <span className="animate-pulse delay-200">•</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Message input */}
      <div className="p-4 border-t">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={newMessageText}
            onChange={(e) => setNewMessageText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Digite sua mensagem..."
            disabled={loading || isStreaming}
            className="flex-1"
            data-testid="ai-chat-input"
          />
          <Button 
            type="submit" 
            disabled={loading || isStreaming || !newMessageText.trim()}
            data-testid="ai-chat-send-button"
          >
            <Send className="h-4 w-4" />
            <span className="sr-only">Enviar</span>
          </Button>
        </form>
      </div>
    </div>
  );
};

export default AIChat;
